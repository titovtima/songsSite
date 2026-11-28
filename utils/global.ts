import musicTheory from '@titovtima/music-theory';
const { getCircleKeys, chordsTextToString, transposeChordsText, changeChordsTextNotation, chordsTextFromPlainText } = musicTheory;
import { songsData } from './getData';

export function clone(object: any): any {
    if (typeof object != 'object') 
        return object;
    if (object.isArray) {
        let result = [];
        for (let a of object) {
            result.push(clone(a));
        }
        return result;
    } else {
        let result: any = {};
        for (let f in object) {
            result[f] = clone(object[f]);
        }
        return result;
    }
}

export function cloneWithDepth(object: any, depth: number): any {
    if (depth <= 0 || typeof object != 'object') 
        return object;
    if (object.isArray) {
        let result = [];
        for (let a of object) {
            result.push(cloneWithDepth(a, depth - 1));
        }
        return result;
    } else {
        let result: any = {};
        for (let f in object) {
            result[f] = cloneWithDepth(object[f], depth - 1);
        }
        return result;
    }
}

export function uniqueFromArr(arr: any[]): any[] {
    return arr.filter((value, index, array) => array.indexOf(value) === index && value != null);
}

const keys = getCircleKeys();

export function getTransposedText(text: string, original: number, shift: number, reduceSpaces: boolean) {
    const settings: any = useCookie('settings');
    return chordsTextToString(transposeChordsText(
        changeChordsTextNotation(
            chordsTextFromPlainText(text, 'English'),
            settings.notation,
            reduceSpaces),
        keys[toValue(original)],
        keys[(toValue(original) + shift) % 12 + ((toValue(original) < 12) ? 0 : 12)],
        reduceSpaces));
}

// export function setDefaultSettings() {
//     let settings: any = useCookie('settings', {path: '/'});
//     if (!settings.value) {
//         settings.value = {};
//     }
//     if (!settings.value.notation) {
//         settings.value.notation = 'English';
//     }
//     if (import.meta.client) {
//         let html = document.documentElement;
//         if (!settings.value.fontSize) {
//             settings.value.fontSize = parseInt(getComputedStyle(html, '').fontSize);
//         }
//     } 
// }

export function getSettings(): Ref<any> {
    let settings: any = useCookie('settings', {path: '/'});
    if (!settings.value) {
        settings.value = {};
    }
    if (!settings.value.notation) {
        settings.value.notation = 'English';
    }
    if (import.meta.client) {
        let html = document.documentElement;
        if (!settings.value.fontSize) {
            settings.value.fontSize = parseInt(getComputedStyle(html, '').fontSize);
        }
    } 
    return settings;
}

export function findInSong(search: string, song: any): boolean {
    let words = search.split(/[^\p{L}]/gu).filter(w => w.length > 0)
    return findWordsInSong(words, song);
} 

export function findWordsInSong(words: any[], song: any): boolean {
    return words.reduce((acc: boolean, word: string) => {
        if (!acc) return false;
        if (song.name.toLowerCase().includes(word)) return true;
        for (let part of song.parts) {
            if (part.data.toLowerCase().includes(word)) return true;
        }
        for (let perf of song.performances) {
            if (perf.songName && perf.songName.toLowerCase().includes(word)) return true;
        }
        return false;
    }, true);
}

export function sortSongs(list: {name: string}[]): any[] {
    return list.sort((song1: { name: string; }, song2: { name: string; }) => {
        if (song1.name < song2.name) return -1;
        if (song1.name > song2.name) return 1;
        else return 0;
    });
}

export function numberToList(n: number | null, base: number): number[] {
  if (n == null) return [];
  let list = [];
  while (n > base - 1) {
    list.push(n % base);
    n = Math.floor(n / base);
  }
  list.push(n);
  return list;
}

export function listToNumber(list: number[], base: number): number | null {
  if (list.length == 0) return null;
  let result = 0;
  for (let i = list.length - 1; i >= 0; i--) {
    result *= base;
    result += list[i];
  }
  return result;
}

export const localStoragePrecachedStatusKey = 'precachedPages';
export function precachePages(showAlert: boolean = false) {
    if (navigator?.serviceWorker?.controller?.state == 'activated') {
        console.log('precaching');
        let list = ['/', '/songs_list/1'];
        for (let song of songsData.value.values()) {
            list.push('/song/' + song.id);
        }
        let success = false;
        let promises = [];
        for (let addr of list) {
            promises.push(fetch(addr).then(() => { success = true; }).catch(() => {}));
        }
        Promise.all(promises).then(() => {
            if (success) {
                localStorage.setItem(localStoragePrecachedStatusKey, new Date().getTime().toString());
                if (showAlert) {
                    alert('Кэш обновлён');
                }
            } else if (showAlert) {
                alert('Ошибка обновления');
            }
        });
    } else if (showAlert) {
        alert('Служба кэширования не запущена');
    }
}

const partNames = ['Куплет', 'Предприпев', 'Припев', 'Мост', 'Бридж', 'Tag', ];
const linesPerSlide = 2;
const splitLines = true;
const maxLineLength = 100;
const filterLangs: (string|null)[] = ['rus'];

export function exportAsText(songData: Song): string {
  let textData = '';
  
  let forFreeShow = true;

  if (forFreeShow)
    textData += '[Пустой]\n\n';
  else
    textData += "Title: " + songData.name + '\n\n';
  let countUnnamed = 1;
  for (let part of songData.parts.filter((part: any) => part.type == 'Text')) {
    if (filterLangs && part.lang && !filterLangs.includes(part.lang) )
      continue;
    if (forFreeShow) {
      let named = false;
      if (part.name != null) {
        for (let name of partNames) {
          if (part.name.toLowerCase().includes(name.toLowerCase())) {
            textData += '[' + name + ']\n';
            named = true;
            break;
          }
        }
      }
      if (!named) {
        // textData += '[' + countUnnamed++ + ']\n';
        textData += '[Часть]\n';
      }
    }
    let countLines = 0;
    for (let line of part.data.split('\n')) {
      line = line.trim();
      if (line.length == 0) continue;
      if (splitLines) {
        while (maxLineLength < line.length) {
          let i = maxLineLength;
          while (line[i] != ' ') i--;
          textData += line.substring(0, i) + '\n';
          countLines++;
          line = line.substring(i+1);
        }
      }
      textData += line + '\n';
      countLines++;
      if (countLines >= linesPerSlide) {
        textData += '\n';
        countLines = 0;
      }
    }
    if (countLines != 0)
      textData += '\n';
  }

  return textData;
}

export async function copyToClipboard(text: string): Promise<boolean> {
    if (navigator && navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch(_) {
            return false;
        }
    } else {
        let textArea = document.createElement("textarea");
        textArea.value = text;

        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.position = "fixed";

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
            var successful = document.execCommand('copy');
            var msg = successful ? 'successful' : 'unsuccessful';
            console.log('Fallback: Copying text command was ' + msg);
            if (successful) {
                return true;
            } else {
                return false;
            }
        } catch (err) {
            console.error('Fallback: Oops, unable to copy', err);
            return false;
        } finally {
            document.body.removeChild(textArea);
        }
    }
}

export function getHost(): string {
    return import.meta.server ?
        (process.env.API_HOST ? process.env.API_HOST : 'songs.istokspb.org') :
        (new URL(window.location.href)).host;
}

export const userData: Ref<any> = ref(null);

export const functionsRefs = {
    saveFunction: ref(() => {}),
}
