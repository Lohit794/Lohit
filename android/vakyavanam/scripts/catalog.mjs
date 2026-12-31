import fs from 'node:fs'
import path from 'node:path'
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
export const write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o)+'\n')
export const books=read('assets/catalog/books.json')
export const key=(code,n)=>code+'.'+n
export const file=(code,n)=>path.join('assets','text',code,n+'.json')
export function resolveBook(s,n){
 const book=books.find(b=>[b.name.toLowerCase(),b.code.toLowerCase()].includes(s?.toLowerCase()))
 if(!book||!Number.isInteger(+n)||+n<1||+n>book.count)throw Error('Use a book name or USFM code and a valid chapter number.')
 return book
}
