const key='rafid-saved-v1';
export const readSaved=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}};
export const writeSaved=(value)=>localStorage.setItem(key,JSON.stringify(value));
export const readProfile=()=>{try{return JSON.parse(localStorage.getItem('rafid-profile-v1')||'null')}catch{return null}};
export const writeProfile=(value)=>localStorage.setItem('rafid-profile-v1',JSON.stringify(value));