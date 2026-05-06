import requests
import time
import json

BASE_URL = "http://localhost:8000"
TOKEN = "" # Needs to be filled or automated login

def login():
    print("--- Autenticando ---")
    try:
        response = requests.post(
            f"{BASE_URL}/token",
            data={"username": "admin", "password": "adminpassword"} # Default creds
        )
        if response.status_code == 200:
            return response.json()["access_token"]
        else:
            print(f"Error login: {response.text}")
            return None
    except Exception as e:
        print(f"Error conexión: {e}")
        return None

def test_performance_accionistas(token):
    headers = {"Authorization": f"Bearer {token}"}
    print("\n--- Probando Rendimiento Accionistas (N+1 Check) ---")
    
    start = time.time()
    response = requests.get(f"{BASE_URL}/accionistas/?limit=100", headers=headers)
    end = time.time()
    
    if response.status_code == 200:
        data = response.json()
        print(f"Éxito: {len(data)} accionistas obtenidos en {end - start:.4f}s")
        # Verificar que las relaciones vengan cargadas
        first = data[0] if data else None
        if first:
            has_asis = "asistencias" in first
            has_repre = "representantes" in first
            print(f"Relaciones presentes: Asistencias={has_asis}, Representantes={has_repre}")
    else:
        print(f"Error: {response.status_code}")

def test_asistencia_flow(token):
    headers = {"Authorization": f"Bearer {token}"}
    print("\n--- Probando Flujo de Asistencia ---")
    
    # 1. Buscar un accionista
    res = requests.get(f"{BASE_URL}/accionistas/?limit=1", headers=headers)
    if res.status_code != 200 or not res.json():
        print("No hay accionistas para probar.")
        return
    
    acc = res.json()[0]
    num = acc["numero_accionista"]
    print(f"Probando con accionista #{num}: {acc['nombre_titular']}")

    # 2. Registrar asistencia
    asis_data = {
        "asistio": True,
        "asistente_nombre": "TEST RUNNER",
        "asistente_identificacion": "9999999999",
        "es_titular": False,
        "numero_accionista": num
    }
    
    res_asis = requests.post(f"{BASE_URL}/asistencia/", json=asis_data, headers=headers)
    if res_asis.status_code == 200:
        print("Asistencia registrada correctamente.")
    else:
        print(f"Error registro asistencia: {res_asis.text}")

    # 3. Verificar en sala
    res_sala = requests.get(f"{BASE_URL}/accionistas/?busqueda=TEST RUNNER", headers=headers)
    if any(a["numero_accionista"] == num for a in res_sala.json()):
        print("Accionista verificado en sala.")
    
    # 4. Limpiar (Eliminar asistencia)
    res_del = requests.delete(f"{BASE_URL}/asistencia/{num}", headers=headers)
    if res_del.status_code == 200:
        print("Asistencia eliminada (limpieza exitosa).")

if __name__ == "__main__":
    t = login()
    if t:
        test_performance_accionistas(t)
        test_asistencia_flow(t)
    else:
        print("Abortando pruebas por falta de token.")
