/** Hand a PDF to the phone's share sheet (Messages, Mail, Files, Print...). On web it downloads. */
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function sharePdf(bytes: Uint8Array, fileName: string, title: string): Promise<'shared' | 'downloaded' | 'unavailable'> {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    return 'downloaded';
  }
  const file = new File(Paths.cache, fileName);
  file.write(bytes);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
  return 'shared';
}
