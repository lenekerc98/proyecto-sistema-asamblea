
def try_read(file_path):
    encodings = ['utf-8', 'utf-16', 'utf-16-le', 'utf-16-be', 'latin-1']
    for enc in encodings:
        try:
            with open(file_path, 'r', encoding=enc) as f:
                content = f.read()
                print(f"--- Encoding: {enc} ---")
                print(content)
                return
        except Exception:
            continue
    print("Failed to read with common encodings")

try_read('c:/LNCZ/Proyecto-asamblea-2026/Backend/requirements.txt')
