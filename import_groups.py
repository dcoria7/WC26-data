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

def load_groups_from_json(json_file_path):
    """
    Carga los grupos desde el archivo JSON
    """
    try:
        with open(json_file_path, 'r', encoding='utf-8') as file:
            data = json.load(file)
            return data.get('all_groups', {})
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

def process_group_data(groups_data):
    """
    Procesa y limpia los datos de los grupos
    """
    processed_groups = {}
    
    for group_id, group_info in groups_data.items():
        processed_group = {
            "name": clean_text_encoding(group_info.get("name", "")),
            "teams": []
        }
        
        # Procesar equipos del grupo
        for team in group_info.get("teams", []):
            processed_team = {
                "name": clean_text_encoding(team.get("name", "")),
                "icon": team.get("icon", ""),
                "points": int(team.get("points", 0)) if team.get("points") is not None else 0,
                "played": int(team.get("played", 0)) if team.get("played") is not None else 0,
                "won": int(team.get("won", 0)) if team.get("won") is not None else 0,
                "drawn": int(team.get("drawn", 0)) if team.get("drawn") is not None else 0,
                "lost": int(team.get("lost", 0)) if team.get("lost") is not None else 0,
                "goals_for": int(team.get("goals_for", 0)) if team.get("goals_for") is not None else 0,
                "goals_against": int(team.get("goals_against", 0)) if team.get("goals_against") is not None else 0,
                "goal_difference": int(team.get("goal_difference", 0)) if team.get("goal_difference") is not None else 0
            }
            processed_group["teams"].append(processed_team)
        
        processed_groups[group_id] = processed_group
    
    return processed_groups

def import_groups_to_firestore(json_file_path='firebase_groups_json.json', 
                              credential_path='copa-mundial-2026-44fff-firebase.json'):
    """
    Importa los grupos del JSON a Firestore
    """
    
    print("🚀 Iniciando importación de grupos...")
    
    # Verificar que el archivo JSON existe
    if not os.path.exists(json_file_path):
        print(f"❌ Error: No se encontró el archivo JSON: {json_file_path}")
        print("📁 Asegúrate de que el archivo esté en el directorio actual")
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
        
        # Cargar grupos desde JSON
        groups_data = load_groups_from_json(json_file_path)
        if groups_data is None:
            return False
        
        print(f"📊 Se encontraron {len(groups_data)} grupos en el archivo JSON")
        
        # Procesar y limpiar datos
        processed_groups = process_group_data(groups_data)
        print("🔄 Datos procesados y limpiados")
        
        # Mostrar estadísticas
        print("\n📈 ESTADÍSTICAS DE GRUPOS:")
        total_teams = 0
        for group_id, group_info in processed_groups.items():
            group_name = group_info.get('name', group_id)
            team_count = len(group_info.get('teams', []))
            total_teams += team_count
            print(f"   {group_name}: {team_count} equipos")
        print(f"   Total: {total_teams} equipos en {len(processed_groups)} grupos")
        
        # Crear documento principal con todos los grupos
        print("\n🔥 Importando estructura principal de grupos...")
        main_doc_ref = db.collection('WCgroups').document('all_groups')
        main_doc_ref.set(processed_groups)
        print("   ✅ Documento principal 'all_groups' creado")
        
        print("\n🎉 ¡IMPORTACIÓN COMPLETADA EXITOSAMENTE!")
        print(f"📊 Total de grupos importados: {len(processed_groups)}")
        print(f"🏆 Total de equipos: {total_teams}")
        print(f"📋 Documento creado: 'WCgroups/all_groups'")
        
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
        
        # Verificar documento principal
        main_doc_ref = db.collection('WCgroups').document('all_groups')
        main_doc = main_doc_ref.get()
        
        print(f"\n🔍 VERIFICACIÓN:")
        if main_doc.exists:
            main_data = main_doc.to_dict()
            print(f"📊 Documento 'all_groups': ✅ Existe")
            print(f"📈 Grupos encontrados: {len(main_data)}")
            
            # Mostrar ejemplo de un grupo
            if main_data:
                first_group = list(main_data.values())[0]
                teams_count = len(first_group.get('teams', []))
                print(f"🔍 Ejemplo - {first_group.get('name', 'N/A')}: {teams_count} equipos")
        else:
            print(f"📊 Documento 'all_groups': ❌ No existe")
        
        return True
        
    except Exception as e:
        print(f"❌ Error en verificación: {str(e)}")
        return False

def main():
    """
    Función principal
    """
    print("⚽ IMPORTADOR DE GRUPOS DE FÚTBOL A FIREBASE")
    print("=" * 50)
    
    # Rutas de archivos (puedes modificar estas rutas)
    json_file = 'firebase_groups_json.json'
    credentials_file = 'copa-mundial-2026-44fff-firebase.json'
    
    # Importar grupos
    success = import_groups_to_firestore(json_file, credentials_file)
    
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