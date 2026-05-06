import pandas as pd
import random

nombres = ["Juan", "Maria", "Carlos", "Ana", "Luis", "Elena", "Jose", "Marta", "David", "Lucia", "Pedro", "Sara", "Andres", "Carmen", "Javier", "Isabel", "Fernando", "Laura", "Diego", "Patricia"]
apellidos = ["Perez", "Gomez", "Lopez", "Diaz", "Martinez", "Garcia", "Fernandez", "Rodriguez", "Sanchez", "Ruiz", "Morales", "Herrera", "Castro", "Vargas", "Ortiz", "Navarro", "Rios", "Mendoza", "Silva", "Rojas"]
empresas_prefijos = ["Grupo", "Inversiones", "Comercializadora", "Servicios", "Consorcio", "Corporacion", "Holdings", "Desarrollos"]
empresas_sufijos = ["S.A.", "Cia. Ltda.", "S.A.S.", "E.P.", "Corp."]
empresas_nombres_centro = ["Andina", "Global", "Nacional", "Pacifico", "Ecuador", "Latam", "Premium", "Innovacion"]

columnas = [
    "numero_accionista", 
    "nombre_titular", 
    "tipo_doc", 
    "num_doc", 
    "correo", 
    "telefono", 
    "total_acciones", 
    "porcentaje_base",
    "vinculo_nombre",
    "vinculo_doc",
    "vinculo_tipo",
    "vinculo_tiene_poder"
]

data = []
total_personas = 388
total_acciones = 1000000

# Distribución variable de acciones
pesos = [random.uniform(0.1, 10.0) for _ in range(total_personas)]
suma_pesos = sum(pesos)
acciones_asignadas = [int((p / suma_pesos) * total_acciones) for p in pesos]

# Ajustar última fila por redondeo
acciones_asignadas[-1] += total_acciones - sum(acciones_asignadas)

for i in range(1, total_personas + 1):
    # Añadir variedad al tipo de documento
    # 80% Cedula, 10% RUC, 5% Pasaporte, 5% Exterior
    rand_doc_type = random.random()
    if rand_doc_type < 0.80:
        tipo_doc_val = "c"
        nombre = f"{random.choice(nombres)} {random.choice(nombres)} {random.choice(apellidos)} {random.choice(apellidos)}"
        doc = f"09{random.randint(10000000, 99999999)}"
    elif rand_doc_type < 0.90:
        tipo_doc_val = "r"
        nombre = f"{random.choice(empresas_prefijos)} {random.choice(empresas_nombres_centro)} {random.choice(empresas_sufijos)}"
        doc = f"09{random.randint(10000000, 99999999)}001"
    elif rand_doc_type < 0.95:
        tipo_doc_val = "p"
        nombre = f"{random.choice(nombres)} {random.choice(apellidos)} (EXTRANJERO)"
        doc = f"P{random.randint(1000000, 9999999)}"
    else:
        tipo_doc_val = "e"
        nombre = f"{random.choice(nombres)} {random.choice(apellidos)} (EXTERIOR)"
        doc = f"EX{random.randint(100000, 999999)}"

    correo = f"correo_prueba_{i}@ejemplo.com"
    tel = f"099{str(i).zfill(7)}"
    
    acc = acciones_asignadas[i-1]
    pct = round((acc / total_acciones) * 100, 6)
    
    # 15% tiene vínculos
    tiene_vinculo = random.random() < 0.15
    v_nombre = f"{random.choice(nombres)} {random.choice(apellidos)} (VINCULO)" if tiene_vinculo else None
    v_doc = f"09{random.randint(10000000, 99999999)}" if tiene_vinculo else None
    v_tipo = random.choice(["Hijo", "Cónyuge", "Representante Legal", "Apoderado"]) if tiene_vinculo else None
    v_poder = random.choice(["SI", "NO"]) if tiene_vinculo else None

    data.append({
        "numero_accionista": i,
        "nombre_titular": nombre.upper(),
        "tipo_doc": tipo_doc_val,
        "num_doc": doc,
        "correo": correo,
        "telefono": tel,
        "total_acciones": acc,
        "porcentaje_base": pct,
        "vinculo_nombre": v_nombre.upper() if v_nombre else None,
        "vinculo_doc": v_doc,
        "vinculo_tipo": v_tipo,
        "vinculo_tiene_poder": v_poder
    })

sum_pct = sum([d["porcentaje_base"] for d in data])
diff = round(100.0 - sum_pct, 6)
data[-1]["porcentaje_base"] = round(data[-1]["porcentaje_base"] + diff, 6)

df = pd.DataFrame(data, columns=columnas)
archivo_salida = "datos_asamblea_388_variado.xlsx"
df.to_excel(archivo_salida, index=False)
print(f"Archivo '{archivo_salida}' generado con éxito.")
