/** Once a display finishes an event, a delayed poll cannot briefly resurrect it. */
export class EventCompletion {
 private finished=new Map<string,number>();
 finish(id:string,expiresAt:number){this.finished.set(id,expiresAt);if(this.finished.size>256)this.finished.delete(this.finished.keys().next().value!);}
 has(id:string,now:number){for(const [key,expiry]of this.finished)if(expiry+60_000<now)this.finished.delete(key);return this.finished.has(id);}
}
