import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import solc from 'solc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const sourcePath = path.join(rootDir, 'contracts', 'TixChainTicket.sol');
const outPath = path.join(rootDir, 'src', 'contracts', 'TixChainTicket.ts');

const source = fs.readFileSync(sourcePath, 'utf8');

const input = {
  language: 'Solidity',
  sources: {
    'TixChainTicket.sol': { content: source },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

if (output.errors) {
  const fatal = output.errors.filter((e) => e.severity === 'error');
  if (fatal.length > 0) {
    console.error(fatal.map((e) => e.formattedMessage).join('\n'));
    process.exit(1);
  }
}

const compiled = output.contracts['TixChainTicket.sol']['TixChainTicket'];
const abi = compiled.abi;
const bytecode = '0x' + compiled.evm.bytecode.object;
const compilerVersion = solc.version();

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const fileContent = `// Auto-generated from contracts/TixChainTicket.sol using solc ${compilerVersion}
export const TIXCHAIN_CONTRACT_NAME = 'TixChainTicket';
export const TIXCHAIN_COMPILER_VERSION = ${JSON.stringify(compilerVersion)};
export const TIXCHAIN_CONTRACT_ABI = ${JSON.stringify(abi, null, 2)};
export const TIXCHAIN_CONTRACT_BYTECODE = ${JSON.stringify(bytecode)};
`;

fs.writeFileSync(outPath, fileContent, 'utf8');
console.log(
  `Compiled TixChainTicket.sol (${abi.length} ABI entries, ${bytecode.length} bytecode chars) -> src/contracts/TixChainTicket.ts`
);
