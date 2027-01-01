import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import {fileURLToPath} from 'node:url'
import {maxUsers,productCount,type DatasetStatus} from './dataset'
const storePath=fileURLToPath(new URL('../../.systemlab/store.db',import.meta.url))
type Audit={users:number,orders:number,products:number,verifiedAt:string}
const readAudit=(db:DatabaseSync)=> db.prepare('SELECT users,orders,products,verifiedAt FROM verifications ORDER BY users DESC LIMIT 1').get() as Audit|undefined

export function grow(target:number|null,file=storePath){
 if(target!==null&&(!Number.isSafeInteger(target)||target<1||target>maxUsers))throw Error('Invalid customer target')
 if(target===null&&!existsSync(file))throw Error('Run npm run db:local -- 1M first.')
 mkdirSync(dirname(file),{recursive:true,mode:0o700})
 const db=new DatabaseSync(file)
 try{
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=1000; BEGIN IMMEDIATE;')
 db.exec(`
 CREATE TABLE IF NOT EXISTS verifications(users INTEGER PRIMARY KEY,orders INTEGER,products INTEGER,verifiedAt TEXT);
 CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY CHECK(id>0),name TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY CHECK(id>0),title TEXT NOT NULL,price INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY CHECK(id>0),customer_id INTEGER NOT NULL REFERENCES customers(id),product_id INTEGER NOT NULL REFERENCES products(id),amount INTEGER NOT NULL,placed TEXT NOT NULL,CHECK(customer_id=(id+1)/2));
 `)
 const existing=Number(db.prepare('SELECT coalesce(max(id),0) n FROM customers').get()?.n)
 const total=Math.max(target??0,existing)
 if(!total)throw Error('Seed a dataset before verifying.')
 if(total>existing){
 if(!existing)db.exec(`WITH RECURSIVE ids(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM ids WHERE n<10000)
 INSERT INTO products SELECT n,'Product '||n,100+(n*71+42)%9900 FROM ids;`)
 db.prepare(`WITH RECURSIVE ids(n) AS (SELECT CAST(? AS INTEGER) UNION ALL SELECT n+1 FROM ids WHERE n<?)
 INSERT INTO customers SELECT n,'Customer '||n FROM ids`).run(existing+1,total)
 db.prepare(`WITH RECURSIVE ids(n) AS (SELECT CAST(? AS INTEGER) UNION ALL SELECT n+1 FROM ids WHERE n<?)
 INSERT INTO orders SELECT n,(n+1)/2,p.id,p.price,date('2025-01-01','+'||((n*131+42)%365)||' days')
 FROM ids JOIN products p ON p.id=1+((n*7879+42)%10000)`).run(existing*2+1,total*2)
 db.exec('CREATE INDEX IF NOT EXISTS orders_customer_date ON orders(customer_id,placed DESC,id DESC); ANALYZE;')
 }
 const row=db.prepare(`SELECT (SELECT count(*) FROM customers) users,(SELECT count(*) FROM products) products,
 (SELECT count(*) FROM orders) orders,(SELECT max(id) FROM orders) lastOrder`).get()!
 if(row.users!==total||row.orders!==2*total||row.lastOrder!==2*total||row.products!==productCount||db.prepare('PRAGMA foreign_key_check').get())throw Error('Dataset verification failed. Growth rolled back.')
 db.prepare('INSERT OR REPLACE INTO verifications VALUES(?,?,?,?)').run(total,2*total,productCount,new Date().toISOString())
 const audit=readAudit(db)!
 db.exec('COMMIT')
 return audit
 }finally{db.close()}
}
export function localStatus(file=storePath):DatasetStatus & {sizes?:number[]}{
 const offline={ready:false,users:0,orders:0,products:0,reason:'Run the SQLite seed command to create a local store.'}
 if(!existsSync(file))return offline
 const db=new DatabaseSync(file,{readOnly:true})
 try{
 const row=readAudit(db)
 return row?{ready:true,...row,sizes:db.prepare('SELECT users FROM verifications ORDER BY users').all().map(r=>Number(r.users))}:offline
 }finally{db.close()}
}
export function localLookup(customer:number,file=storePath){
 if(!Number.isSafeInteger(customer)||customer<1||customer>maxUsers)throw Error('Invalid customer ID')
 const db=new DatabaseSync(file,{readOnly:true})
 try{
 db.exec('BEGIN')
 const audit=readAudit(db)
 if(!audit||customer>audit.users)throw Error('Customer outside verified range')
 const sql=`SELECT c.name,o.id,p.title product,o.amount,o.placed FROM customers c JOIN orders o ON c.id=o.customer_id JOIN products p ON p.id=o.product_id WHERE c.id=? ORDER BY o.placed DESC,o.id DESC LIMIT 10`
 const start=performance.now()
 const rows=db.prepare(sql).all(customer)
 const elapsedMs=Number((performance.now()-start).toFixed(3))
 if(!rows.length)throw Error('No orders found')
 const plan=db.prepare('EXPLAIN QUERY PLAN '+sql).all(customer).map(r=>r.detail).join('\n')
 return {customer,name:rows[0].name,users:audit.users,verifiedAt:audit.verifiedAt,orders:rows.map(({id,product,amount,placed})=>({id,product,amount,placed})),elapsedMs,plan}
 }finally{db.close()}
}
