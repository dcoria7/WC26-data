#!/usr/bin/env python3
import json
import sys
import os
from datetime import datetime

# Agregar el path de pipx para firebase-admin
pipx_base = os.path.expanduser("~/.local/share/pipx/venvs/firebase-admin/lib")
if os.path.exists(pipx_base):
    for dir_name in os.listdir(pipx_base):
        if dir_name.startswith("python"):
            pipx_path = os.path.join(pipx_base, dir_name, "site-packages")
            if os.path.exists(pipx_path):
                sys.path.insert(0, pipx_path)
                break

try:
    import firebase_admin
    from firebase_admin import credentials, firestore
except ImportError as e:
    print("❌ Error: No se pudo importar firebase-admin")
    print("🔧 Ejecuta: pip3 install firebase-admin")
    sys.exit(1)

def load_matches_from_json(json_file_path):
    """
    Carga los partidos desde el archivo JSON.
    Acepta all_matches como arreglo (recomendado para Firestore / Swift) o como { "matches": [...] }.
    """
    try:
        with open(json_file_path, 'r', encoding='utf-8') as file:
            data = json.load(file)
            am = data.get('all_matches')
            if isinstance(am, list):
                return am
            if isinstance(am, dict):
                return am.get('matches', [])
            return []
    except FileNotFoundError:
        print(f"❌ Error: No se encontró el archivo {json_file_path}")
        return None
    except json.JSONDecodeError as e:
        print(f"❌ Error al decodificar JSON: {str(e)}")
        return None
    except Exception as e:
        print(f"❌ Error inesperado: {str(e)}")
        return None

def clean_text_encoding(text):
    """
    Limpia problemas de codificación en el texto
    """
    if not isinstance(text, str):
        return text
    
    # Diccionario de reemplazos para caracteres mal codificados
    replacements = {
        'Ã¡': 'á',
        'Ã©': 'é', 
        'Ã­': 'í',
        'Ã³': 'ó',
        'Ãº': 'ú',
        'Ã±': 'ñ',
        'Ã\x81': 'Á',
        'Ã\x89': 'É',
        'Ã\x8d': 'Í',
        'Ã\x93': 'Ó',
        'Ã\x9a': 'Ú',
        'Ã\x91': 'Ñ'
    }
    
    cleaned_text = text
    for old, new in replacements.items():
        cleaned_text = cleaned_text.replace(old, new)
    
    return cleaned_text

def process_match_data(match):
    """
    Procesa y limpia los datos de un partido individual
    """
    processed_match = {}
    
    for key, value in match.items():
        # Convertir valores null de JSON a None de Python
        if value is None or value == "null":
            processed_match[key] = None
        # Asegurar que los números son del tipo correcto
        elif key == "matchday":
            if value is None or value == "null":
                processed_match[key] = None
            else:
                try:
                    processed_match[key] = int(value)
                except (ValueError, TypeError):
                    processed_match[key] = None
        # Asegurar que los scores son números o None
        elif key in ["homeScore", "awayScore"]:
            if value is None or value == "null":
                processed_match[key] = None
            else:
                try:
                    processed_match[key] = int(value)
                except (ValueError, TypeError):
                    processed_match[key] = None
        else:
            if isinstance(value, str):
                processed_match[key] = clean_text_encoding(value)
            else:
                processed_match[key] = value
    
    return processed_match

def calculate_statistics(matches):
    """
    Calcula estadísticas básicas de los partidos
    """
    group_stage_count = len([m for m in matches if m.get('phase') == 'group_stage'])
    knockout_count = len(matches) - group_stage_count
    
    return {
        'group_stage': group_stage_count,
        'knockout_stage': knockout_count
    }

def import_matches_to_firestore(json_file_path='firebase_matches_json.json', 
                               credential_path='copa-mundial-2026-44fff-firebase.json'):
    """
    Importa los partidos del JSON a Firestore
    """
    
    print("🚀 Iniciando importación de partidos...")
    
    # Verificar que el archivo JSON existe
    if not os.path.exists(json_file_path):
        print(f"❌ Error: No se encontró el archivo JSON: {json_file_path}")
        print("📝 Asegúrate de que el archivo esté en el directorio actual")
        return False
    
    # Verificar que el archivo de credenciales existe
    if not os.path.exists(credential_path):
        print(f"❌ Error: No se encontró el archivo de credenciales: {credential_path}")
        print("🔧 Descarga el archivo de credenciales desde Firebase Console")
        return False
    
    try:
        # Inicializar Firebase Admin SDK
        if not firebase_admin._apps:
            cred = credentials.Certificate(credential_path)
            firebase_admin.initialize_app(cred)
        
        # Obtener cliente de Firestore
        db = firestore.client()
        
        # Cargar partidos desde JSON
        matches = load_matches_from_json(json_file_path)
        if matches is None:
            return False
        
        print(f"📊 Se encontraron {len(matches)} partidos en el archivo JSON")
        
        # Procesar y limpiar datos
        processed_matches = []
        for match in matches:
            processed_match = process_match_data(match)
            processed_matches.append(processed_match)
        
        print("🔄 Datos procesados y limpiados")
        
        # Calcular estadísticas
        statistics = calculate_statistics(processed_matches)
        
        # Mostrar estadísticas
        print("\n📈 ESTADÍSTICAS DE PARTIDOS:")
        print(f"   Fase de Grupos: {statistics['group_stage']} partidos")
        print(f"   Eliminatorias: {statistics['knockout_stage']} partidos")
        print(f"   Total: {len(processed_matches)} partidos")
        
        # Crear documento resumen con todos los partidos
        # all_matches debe ser un ARRAY en Firestore (clientes iOS/Swift lo decodifican así).
        print("\n📋 Creando documento resumen...")
        summary_doc = {
            'all_matches': processed_matches,
            'total_matches': len(processed_matches),
            'last_updated': firestore.SERVER_TIMESTAMP,
            'statistics': statistics
        }
        
        db.collection('WCtournament').document('matches').set(summary_doc)
        
        print("\n🎉 ¡IMPORTACIÓN COMPLETADA EXITOSAMENTE!")
        print(f"📋 Documento resumen creado en 'WCtournament/matches'")
        
        print("\n🔗 Ve a Firebase Console para verificar:")
        print("https://console.firebase.google.com/project/copa-mundial-2026-44fff/firestore")
        
        return True
        
    except Exception as e:
        print(f"❌ Error durante la importación: {str(e)}")
        print("\n🔧 Posibles soluciones:")
        print("1. Verifica que el archivo de credenciales esté en la ruta correcta")
        print("2. Asegúrate de que el proyecto ID sea correcto")
        print("3. Verifica que tengas permisos en Firestore")
        print("4. Revisa que el archivo JSON tenga el formato correcto")
        return False

def verify_import():
    """
    Verifica que los datos se importaron correctamente
    """
    try:
        db = firestore.client()
        
        # Verificar documento resumen
        summary_ref = db.collection('WCtournament').document('matches')
        summary_doc = summary_ref.get()
        
        if summary_doc.exists:
            summary_data = summary_doc.to_dict()
            print(f"📋 Resumen encontrado: {summary_data.get('total_matches', 0)} partidos totales")
        
        return True
        
    except Exception as e:
        print(f"❌ Error en verificación: {str(e)}")
        return False

def main():
    """
    Función principal
    """
    print("⚽ IMPORTADOR DE PARTIDOS DE FÚTBOL A FIREBASE")
    print("=" * 50)
    
    # Rutas de archivos (puedes modificar estas rutas)
    json_file = 'firebase_matches_json.json'
    credentials_file = 'copa-mundial-2026-44fff-firebase.json'
    
    # Importar partidos
    success = import_matches_to_firestore(json_file, credentials_file)
    
    if success:
        # Verificar importación
        print("\n🔍 Verificando importación...")
        verify_import()
    else:
        print("\n❌ La importación falló. Revisa los errores anteriores.")
        sys.exit(1)
    
    print("\n✅ Proceso completado.")

if __name__ == "__main__":
    main()