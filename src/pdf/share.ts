/** Hand a PDF to the phone's share sheet (Messages, Mail, Files, Print...). In a browser, phones and tablets get their share sheet and computers a download. */
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function sharePdf(bytes: Uint8Array, fileName: string, title: string): Promise<'shared' | 'downloaded' | 'unavailable'> {
  if (Platform.OS === 'web') {
    const file = new window.File([bytes as BlobPart], fileName, { type: 'application/pdf' });
    if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return 'shared';
      } catch (e) {
        /* Closing the share sheet is a choice; anything else falls through to a download. */
        if ((e as Error).name === 'AbortError') return 'shared';
      }
    }
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return 'downloaded';
  }
  const file = new File(Paths.cache, fileName);
  file.write(bytes);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
  return 'shared';
}
