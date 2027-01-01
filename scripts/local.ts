import {grow,localLookup} from '../services/ecommerce/local-store'
import {parseSize} from '../services/ecommerce/dataset'
if(process.argv.length!==3)throw Error('Usage: npm run db:local -- 1M | 2M | verify')
const target=process.argv[2]==='verify'?null:parseSize(process.argv[2])
const report=grow(target)
console.log('Verified SQLite dataset',report)
console.log('Last customer lookup',localLookup(report.users))
