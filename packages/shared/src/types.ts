export interface MailAccount { id:string; label:string; provider:'gmail'|'microsoft'|'imap'; address:string; }
export interface MailProfile { id:string; name:string; theme:'light'|'dark'; accent:string; accountIds:string[]; }
export interface MailSummary { id:string; accountId:string; subject:string; from:string; receivedAt:string; unread:boolean; }
