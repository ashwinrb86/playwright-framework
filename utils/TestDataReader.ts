import fs from 'fs';
import path from 'path';

/** Shape of test-data/testData.json. Update it when you add new keys to the JSON file. */
export interface TestData {
    login: {
        email: string;
        password: string;
    };
    invalidLogin: {
        invalidEmail: string;
        invalidPassword: string;
    };
}

/** Reads test data from test-data/testData.json once and caches it. */
export class TestDataReader {
    private static readonly filePath = path.resolve(__dirname, '../test-data/testData.json');
    private static cache: TestData | undefined;

    static getAll(): TestData {
        if (!this.cache) {
            this.cache = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as TestData;
        }
        return this.cache;
    }

    /** Typed access to one top-level key, e.g. TestDataReader.get('login'). */
    static get<K extends keyof TestData>(key: K): TestData[K] {
        return this.getAll()[key];
    }
}
