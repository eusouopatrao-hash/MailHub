interface ProfileAccount {name:string;tag:string;color:string}
export function linkableAccounts(existing:{name:string}[],authorized:string[]):string[];
export function linkSelectedAccounts(existing:ProfileAccount[],authorized:string[],selected:string[],color:string):ProfileAccount[];
