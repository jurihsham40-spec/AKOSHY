import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { PROJECT_FILES } from '../data/projectFiles';

export async function downloadProjectZip(): Promise<void> {
  const zip = new JSZip();
  const rootFolder = zip.folder('Akooshi') || zip;

  // Add all files
  for (const file of PROJECT_FILES) {
    rootFolder.file(file.path, file.content);
  }

  // Generate ZIP file
  const blob = await zip.generateAsync({ type: 'blob' });
  saveAs(blob, 'Akooshi-v0.1-Windows.zip');
}
