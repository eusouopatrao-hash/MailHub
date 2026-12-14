interface FolderMessage {
 account: string;
 gmailId?: string;
 gmailFolder?: string;
 receivedAt?: number;
}
type PageCursors = Record<string,string>;
export function mailboxMessageKey(account:string,id:string):string;
export function mergeFolderMessages<T extends FolderMessage>(previous:T[],incoming:T[],folder:string,emails:string[],keepPrevious:boolean):T[];
export function folderPageCursors(cursors:PageCursors|undefined,emails:string[],selectedAccount:string):PageCursors;
export function updateFolderCursors(previous:PageCursors|undefined,returned:PageCursors,requested?:PageCursors):PageCursors;
