import fs from 'fs';
import path from 'path';

const publicDir = path.join(process.cwd(), 'public', 'Dados pa jugar');
const skins = fs.readdirSync(publicDir, { withFileTypes: true })
  .filter(dirent => dirent.isDirectory() && dirent.name !== 'Dados generales')
  .map(dirent => dirent.name);

const manifest = {};

skins.forEach(skin => {
  manifest[skin] = {
    thumbnail: `/Dados pa jugar/Dados generales/${skin}.jpg`,
    faces: {}
  };

  const skinDir = path.join(publicDir, skin);
  const diceTypes = fs.readdirSync(skinDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);

  diceTypes.forEach(diceType => {
    manifest[skin].faces[diceType] = {};
    const diceDir = path.join(skinDir, diceType);
    const files = fs.readdirSync(diceDir);
    
    files.forEach(file => {
      // Expecting something like dadosbrillantes__15.jpg
      const match = file.match(/(\d+)\.(jpg|png|jpeg)$/i);
      if (match) {
        const value = match[1];
        manifest[skin].faces[diceType][value] = `/Dados pa jugar/${skin}/${diceType}/${file}`;
      }
    });
  });
});

fs.writeFileSync(path.join(process.cwd(), 'src', 'diceManifest.json'), JSON.stringify(manifest, null, 2));
console.log('Manifest generated successfully.');
