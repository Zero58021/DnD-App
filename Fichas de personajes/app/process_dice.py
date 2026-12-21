import os
from rembg import remove
from PIL import Image

def process_image(filepath, outpath):
    print(f"Processing {filepath}...")
    with open(filepath, 'rb') as f:
        input_image = f.read()
    
    # Remove background
    output_image = remove(input_image)
    
    # Save temporarily
    tmp_path = "tmp_img.png"
    with open(tmp_path, 'wb') as f:
        f.write(output_image)
    
    # Rotate 90 degrees left (counter-clockwise)
    img = Image.open(tmp_path)
    img_rotated = img.rotate(90, expand=True) # 90 is counter-clockwise (left)
    
    # Save the final image
    img_rotated.save(outpath, format="PNG")
    os.remove(tmp_path)
    print(f"Saved {outpath}")

folders = [
    r"e:\DyD\D&D\D&D\PROYECTOS FUNCIONALES\Fichas de personajes\app\public\Dados",
    r"e:\DyD\D&D\D&D\PROYECTOS FUNCIONALES\Tirada de dados\dice-simulator\Dados",
    r"e:\DyD\D&D\D&D\PROYECTOS FUNCIONALES\Fichas de personajes\app\dist\Dados"
]

files = ["D1.jpg", "D20.jpg"]

for base_dir in folders:
    if not os.path.exists(base_dir):
        continue
    for filename in files:
        filepath = os.path.join(base_dir, filename)
        outpath = os.path.join(base_dir, filename.replace('.jpg', '.png'))
        if os.path.exists(filepath):
            process_image(filepath, outpath)
        else:
            print(f"File not found: {filepath}")
