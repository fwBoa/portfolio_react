/** Contenu d'un fichier en base64, sans l'en-tête `data:`. */
export const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => reject(new Error('Ce fichier est illisible.'));
    reader.readAsDataURL(blob);
  });
