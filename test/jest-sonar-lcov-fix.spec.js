const fs = require('fs');
const os = require('os');
const path = require('path');

const fse = require('fs-extra');
const { expect } = require('chai');

describe('Jest Sonar LCOV fix', () => {
    let tmpDir;

    beforeEach(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jhipster-vuejs-lcov-'));
    });

    afterEach(() => {
        fse.removeSync(tmpDir);
    });

    it('remaps external Vue script coverage to component TypeScript files', () => {
        const projectRoot = tmpDir;
        const scriptDir = path.join(projectRoot, 'src/test/javascript');
        const componentDir = path.join(projectRoot, 'src/main/webapp/app/entities/book');
        const coverageDir = path.join(projectRoot, 'target/test-results');

        fs.mkdirSync(scriptDir, { recursive: true });
        fs.mkdirSync(componentDir, { recursive: true });
        fs.mkdirSync(coverageDir, { recursive: true });

        const fixerTemplate = fs.readFileSync(
            path.join(__dirname, '../generators/client/templates/vue/src/test/javascript/jest-sonar-lcov-fix.js.ejs'),
            'utf8'
        );
        const fixerPath = path.join(scriptDir, 'jest-sonar-lcov-fix.js');
        fs.writeFileSync(fixerPath, fixerTemplate.replace('<%= BUILD_DIR %>', 'target/'));
        fs.writeFileSync(
            path.join(componentDir, 'book.vue'),
            '<template><div /></template>\n<script lang="ts" src="./book.component.ts">\n</script>\n'
        );
        fs.writeFileSync(path.join(componentDir, 'book.component.ts'), 'export default class Book {}\n');
        fs.writeFileSync(
            path.join(coverageDir, 'lcov.info'),
            [
                'TN:',
                'SF:src/main/webapp/app/entities/book/book.vue',
                'DA:1,1',
                'end_of_record',
                'SF:src/main/webapp/app/plain.vue',
                'DA:1,1',
                'end_of_record',
                ''
            ].join('\n')
        );

        // eslint-disable-next-line global-require, import/no-dynamic-require
        require(fixerPath).fixLcovForSonar();

        const fixedLcov = fs.readFileSync(path.join(coverageDir, 'lcov.info'), 'utf8');

        expect(fixedLcov).to.include('SF:src/main/webapp/app/entities/book/book.component.ts');
        expect(fixedLcov).to.include('SF:src/main/webapp/app/plain.vue');
        expect(fixedLcov).not.to.include('SF:src/main/webapp/app/entities/book/book.vue');
    });
});
