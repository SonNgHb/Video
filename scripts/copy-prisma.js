const fs = require('fs')
const path = require('path')

exports.default = async function (context) {
    const from = path.join(process.cwd(), 'node_modules', '.prisma')
    const to = path.join(
        context.appOutDir,
        'resources',
        'app',
        'node_modules',
        '.prisma'
    )

    if (!fs.existsSync(from)) {
        throw new Error('Missing node_modules/.prisma')
    }

    fs.mkdirSync(path.dirname(to), { recursive: true })
    fs.cpSync(from, to, { recursive: true, force: true })

    console.log('[afterPack] Prisma copied')
}