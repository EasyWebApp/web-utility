import './JSDOM';
import { describe, expect, fn, it } from './API';
import {
    likeNull,
    isEmpty,
    classNameOf,
    assertInheritance,
    proxyPrototype,
    byteLength,
    toHyphenCase,
    toCamelCase,
    encodeBase64,
    decodeBase64,
    objectFrom,
    DiffStatus,
    diffKeys,
    likeArray,
    isTypedArray,
    makeArray,
    splitArray,
    groupBy,
    countBy,
    findDeep,
    treeFrom,
    cache,
    mergeStream,
    createAsyncIterator,
    ByteSize
} from '../source/data';
import { sleep } from '../source/timer';

describe('Data', () => {
    it('should detect Meaningless Null-like Values', () => {
        expect(
            [0, false, '', null, undefined, NaN, [], {}].map(likeNull)
        ).toEqual([false, false, false, true, true, true, false, false]);
    });

    it('should detect Meaningless Empty Values', () => {
        expect(
            [0, false, '', null, undefined, NaN, [], {}].map(isEmpty)
        ).toEqual([false, false, true, true, true, true, true, true]);
    });

    it('should return the Class Name of an object', () => {
        class NewObject {}

        expect(classNameOf(new NewObject())).toBe('Object');

        expect(classNameOf(new URLSearchParams(''))).toBe('URLSearchParams');
    });

    it('should detect the inheritance of Sub & Super classes', () => {
        class A {}
        class B extends A {}
        class C extends B {}

        expect(assertInheritance(C, A)).toBeTruthy();
    });

    it('should proxy the Prototype object of a Class', () => {
        const setter = fn();

        class ProxyElement extends HTMLElement {
            #props = {};

            toJSON() {
                return this.#props;
            }

            constructor() {
                super();
                proxyPrototype(this, this.#props, setter);
            }
        }
        customElements.define('proxy-tag', ProxyElement);

        const proxyElement = new ProxyElement();

        Reflect.set(proxyElement, 'test', 'example');

        expect(proxyElement.toJSON()).toEqual({ test: 'example' });

        expect(setter).toHaveBeenCalledTimes(1);
        expect(setter).toHaveBeenCalledWith('test', 'example');
    });

    it('should calculate the Byte Length of a String', () => {
        expect(byteLength('123')).toBe(3);

        expect(byteLength('xＸ中')).toBe(5);
    });

    it('should convert a Camel-case String to Hyphen-case', () => {
        expect(toHyphenCase('smallCamel')).toBe('small-camel');
        expect(toHyphenCase('LargeCamel')).toBe('large-camel');
        expect(toHyphenCase('With space')).toBe('with-space');
        expect(toHyphenCase('With Space')).toBe('with-space');
        expect(toHyphenCase('with space')).toBe('with-space');
        expect(toHyphenCase('with Space')).toBe('with-space');
    });

    it('should convert a Hyphen-case String to Camel-case', () => {
        expect(toCamelCase('small-camel')).toBe('smallCamel');
        expect(toCamelCase('large-camel', true)).toBe('LargeCamel');
        expect(toCamelCase('Small Camel')).toBe('smallCamel');
    });

    it('should encode and decode Base64 with Unicode support', () => {
        // Test basic ASCII
        const ascii = 'Hello World';
        expect(decodeBase64(encodeBase64(ascii))).toBe(ascii);

        // Test Unicode characters
        const unicode = 'Hello 世界 🌍 😀';
        expect(decodeBase64(encodeBase64(unicode))).toBe(unicode);

        // Test various Unicode ranges
        const emoji = '🚀🎉🌟💖';
        expect(decodeBase64(encodeBase64(emoji))).toBe(emoji);

        // Test mathematical symbols
        const math = '∑∏∫∆∇∂';
        expect(decodeBase64(encodeBase64(math))).toBe(math);

        // Test empty string
        expect(decodeBase64(encodeBase64(''))).toBe('');

        // Test known Base64 encoding
        expect(encodeBase64('Hello')).toBe('SGVsbG8=');
        expect(decodeBase64('SGVsbG8=')).toBe('Hello');

        // Test known Unicode encoding
        expect(encodeBase64('世界')).toBe('5LiW55WM');
        expect(decodeBase64('5LiW55WM')).toBe('世界');
    });

    it('should build an Object with Key & Value arrays', () => {
        expect(objectFrom([1, '2'], ['x', 'y'])).toStrictEqual({
            x: 1,
            y: '2'
        });
    });

    it('should find out Old, Same & New keys from 2 keys arrays', () => {
        expect(diffKeys(['a', 'b'], ['b', 'c'])).toEqual({
            map: { a: DiffStatus.Old, b: DiffStatus.Same, c: DiffStatus.New },
            group: {
                [DiffStatus.Old]: [['a', DiffStatus.Old]],
                [DiffStatus.Same]: [['b', DiffStatus.Same]],
                [DiffStatus.New]: [['c', DiffStatus.New]]
            }
        });
    });

    it('should ignore duplicate keys when comparing key arrays', () => {
        expect(diffKeys(['a', 'a', 'b'], ['b', 'b', 'c', 'c'])).toEqual({
            map: { a: DiffStatus.Old, b: DiffStatus.Same, c: DiffStatus.New },
            group: {
                [DiffStatus.Old]: [['a', DiffStatus.Old]],
                [DiffStatus.Same]: [['b', DiffStatus.Same]],
                [DiffStatus.New]: [['c', DiffStatus.New]]
            }
        });
    });

    it('should detect an Object whether is Array-like or not', () => {
        expect(likeArray(NaN)).toBe(false);
        expect(likeArray('a')).toBe(true);
        expect(likeArray({ 0: 'a' })).toBe(false);
        expect(likeArray({ 0: 'a', length: 1 })).toBe(true);
    });

    it('should detect an Object whether is TypedArray or not', () => {
        expect(isTypedArray([])).toBe(false);
        expect(isTypedArray(new Uint32Array())).toBe(true);
    });

    it('should make sure the result is an Array', () => {
        expect(makeArray()).toStrictEqual([]);
        expect(makeArray('a')).toStrictEqual(['a']);
        expect(makeArray({ 0: 'a' })).toStrictEqual([{ 0: 'a' }]);
        expect(makeArray({ 0: 'a', length: 1 })).toStrictEqual(['a']);

        const list = [0];
        expect(makeArray(list)).toBe(list);
    });

    it('should split an Array into several arrays with Unit Size', () => {
        expect(splitArray([1, 2, 3, 4, 5, 6], 3)).toEqual([
            [1, 2, 3],
            [4, 5, 6]
        ]);
        expect(splitArray([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([
            [1, 2, 3],
            [4, 5, 6],
            [7]
        ]);
    });

    describe('Group by', () => {
        it('should handle single Group Key', () => {
            expect(groupBy([{ a: 1 }, { a: 2 }], 'a')).toEqual(
                expect.objectContaining({
                    '1': [{ a: 1 }],
                    '2': [{ a: 2 }]
                })
            );
        });

        it('should handle multiple Group Keys', () => {
            expect(
                groupBy(
                    [{ a: [1, 2] }, { a: [2, 3] }, { b: 4 }],
                    ({ a = [] }) => a
                )
            ).toEqual(
                expect.objectContaining({
                    '1': [{ a: [1, 2] }],
                    '2': [{ a: [1, 2] }, { a: [2, 3] }],
                    '3': [{ a: [2, 3] }]
                })
            );
        });

        it('should group keys inherited from Object.prototype as own properties', () => {
            const first = {
                tags: ['constructor', 'toString', '__proto__', '__proto__']
            };
            const second = { tags: ['constructor', 'valueOf', '__proto__'] };
            const groups = groupBy([first, second], 'tags');

            expect(Object.keys(groups)).toEqual([
                'constructor',
                'toString',
                '__proto__',
                'valueOf'
            ]);
            expect(groups['constructor']).toEqual([first, second]);
            expect(groups['toString']).toEqual([first]);
            expect(groups['__proto__']).toEqual([first, second]);
            expect(groups['valueOf']).toEqual([second]);
            expect(Object.getPrototypeOf(groups)).toBe(Object.prototype);
        });
    });

    describe('Count by', () => {
        it('should handle a simple Group Key', () => {
            expect(countBy([{ a: 1 }, { a: 1 }], 'a')).toEqual(
                expect.objectContaining({ '1': 2 })
            );
        });

        it('should handle a custom Group Key', () => {
            expect(
                countBy(
                    [{ date: '1989-04-26' }, { date: '1989-06-04' }],
                    ({ date }) => new Date(date).getFullYear()
                )
            ).toEqual(expect.objectContaining({ '1989': 2 }));
        });

        it('should count keys inherited from Object.prototype', () => {
            expect(
                countBy(
                    [
                        { tags: ['constructor', 'toString', '__proto__'] },
                        { tags: ['constructor', 'valueOf', '__proto__'] }
                    ],
                    'tags'
                )
            ).toStrictEqual(
                Object.fromEntries([
                    ['constructor', 2],
                    ['toString', 1],
                    ['__proto__', 2],
                    ['valueOf', 1]
                ])
            );
        });
    });

    it('should find data in Nested Object Array', () => {
        const data = [
            { name: 'a' },
            { name: 'b', list: [{ name: 'c' }] },
            { name: 'd' }
        ];

        expect(
            findDeep(data, 'list', ({ name }) => name === 'c')
        ).toStrictEqual([
            {
                name: 'b',
                list: [{ name: 'c' }]
            },
            { name: 'c' }
        ]);
    });

    it('should build a Tree from a flat Array', () => {
        interface Item {
            id: number;
            name: string;
            parentId?: number;
            children?: Item[];
        }
        const data: Item[] = [
            { id: 1, name: 'a' },
            { id: 2, name: 'b', parentId: 1 },
            { id: 3, name: 'c', parentId: 1 },
            { id: 4, name: 'd', parentId: 2 }
        ];
        const tree = treeFrom(data, 'id', 'parentId', 'children');

        expect(tree).toEqual([
            {
                id: 1,
                name: 'a',
                children: [
                    {
                        id: 2,
                        name: 'b',
                        parentId: 1,
                        children: [{ id: 4, name: 'd', parentId: 2 }]
                    },
                    { id: 3, name: 'c', parentId: 1 }
                ]
            }
        ]);
    });

    describe('Function Cache', () => {
        it('should cache result of a Sync Function', () => {
            const add = cache((_, x: number, y: number) => x + y, 'add');

            expect(add(1, 1)).toBe(2);
            expect(add(1, 2)).toBe(2);
        });

        it('should cache result of an Async Function', async () => {
            const origin = fn(() => Promise.resolve(1));
            const asyncFunc = cache(origin, 'async');

            expect(asyncFunc()).toBeInstanceOf(Promise);
            expect(asyncFunc()).toBe(asyncFunc());
            expect(await asyncFunc()).toBe(1);
            expect(origin).toHaveBeenCalledTimes(1);
        });

        it('should renew Cache data manually', async () => {
            const asyncFunc = cache(async (clean, data: any) => {
                setTimeout(clean, 1000);

                return data;
            }, 'cleanable');

            expect(await asyncFunc(1)).toBe(1);
            expect(await asyncFunc(2)).toBe(1);

            await sleep();
            expect(await asyncFunc(3)).toBe(3);
        });
    });

    it('should wrap some Async Data into an Async Generator', async () => {
        const disposer = fn();

        const stream = createAsyncIterator<number>(({ next, complete }) => {
            setTimeout(() => next(1));
            setTimeout(() => next(2));
            setTimeout(() => (next(3), complete()));

            return disposer;
        });

        const list: number[] = [];

        for await (const item of stream) list.push(item);

        expect(list).toEqual([1, 2, 3]);
        expect(disposer).toHaveBeenCalledTimes(1);
    });

    it('should merge some Async Generators into one', async () => {
        const list: number[] = [],
            stream = mergeStream(
                async function* () {
                    yield* [1, 3];
                },
                async function* () {
                    yield* [2, 4, 5];
                }
            );
        for await (const item of stream) list.push(item);

        expect(list).toEqual([1, 2, 3, 4, 5]);
    });

    it('should convert Byte Size number to Human Readable string', () => {
        expect(new ByteSize(65535).toShortString()).toBe('64.00 KB');
    });
});
