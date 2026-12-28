import { wrapReferenceSiblings } from '../schema-references';

const code ={ $ref: '#/components/schemas/Code', maxLength: 5 };

describe('wrapReferenceSiblings', () => {
  it('puts the $ref of a schema with other constraints under allOf, wherever a schema sits', () => {
    const document = {
      components: { schemas: { A: { ...code }, B: { $ref: '#/x', allOf: [{ minLength: 2 }] } } },
      paths: {
        '/p': {
          parameters: [{ name: 'q', in: 'query', schema: { ...code } }],
          get: {
            responses: {
              200: {
                description: 'ok',
                content: {
                  'application/json': {
                    schema: {
                      properties: { schema: { ...code }, list: { items: [{ ...code }] } },
                      oneOf: [{ ...code }],
                    },
                  },
                },
              },
            },
          },
        },
      },
    };
    wrapReferenceSiblings(document);
    const wrapped = { allOf: [{ $ref: '#/components/schemas/Code' }], maxLength: 5 };
    // After the members already there, so a pointer to one of them still names it
    expect(document.components.schemas).toEqual({ A: wrapped, B: { allOf: [{ minLength: 2 }, { $ref: '#/x' }] } });
    expect(document.paths['/p'].parameters[0].schema).toEqual(wrapped);
    const schema = document.paths['/p'].get.responses[200].content['application/json'].schema;
    expect(schema).toEqual({ properties: { schema: wrapped, list: { items: [wrapped] } }, oneOf: [wrapped] });
  });

  it('walks the entries of a map of objects whatever their names, a response named default included', () => {
    const document = {
      paths: { '/p': { get: { responses: { default: { content: { 'application/json': { schema: { ...code } } } } } } } },
      components: { responses: { example: { content: { 'text/plain': { schema: { ...code } } } } } },
    };
    wrapReferenceSiblings(document);
    const wrapped = { allOf: [{ $ref: '#/components/schemas/Code' }], maxLength: 5 };
    expect(document.paths['/p'].get.responses.default.content['application/json'].schema).toEqual(wrapped);
    expect(document.components.responses.example.content['text/plain'].schema).toEqual(wrapped);
  });

  it('reads a name that starts with x- as a name, and as an extension where the object can have one', () => {
    const named = () => ({ 'x-rate-limit': { schema: { ...code } }, plain: { schema: { ...code } } });
    const document = {
      paths: {
        'x-paths': { get: { parameters: [{ schema: { ...code } }] } },
        '/p': {
          get: {
            responses: {
              'x-responses': { content: { 'text/plain': { schema: { ...code } } } },
              200: { headers: named(), content: { 'x-custom/type': { schema: { ...code } } } },
            },
          },
        },
      },
      components: { parameters: named(), headers: named(), 'x-components': named() },
    };
    wrapReferenceSiblings(document);
    const schema = { allOf: [{ $ref: '#/components/schemas/Code' }], maxLength: 5 };
    const wrapped = { 'x-rate-limit': { schema }, plain: { schema } };
    const left = { schema: code };
    expect(document).toEqual({
      paths: {
        'x-paths': { get: { parameters: [left] } },
        '/p': {
          get: {
            responses: {
              'x-responses': { content: { 'text/plain': left } },
              200: { headers: wrapped, content: { 'x-custom/type': { schema } } },
            },
          },
        },
      },
      components: { parameters: wrapped, headers: wrapped, 'x-components': { 'x-rate-limit': left, plain: left } },
    });
  });

  it('writes a long allOf list that schemas share once, and a short one for each of them', () => {
    const allOf = (length: number) => Array.from({ length }, () => ({ minLength: 2 }));
    for (const [length, written] of [[64, true], [65, false]] as const) {
      const list = allOf(length);
      const schemas: Record<string, object> = {
        A: { $ref: '#/x', allOf: list },
        B: { $ref: '#/y', allOf: list },
        C: { $ref: '#/z', allOf: allOf(length) },
      };
      wrapReferenceSiblings({ components: { schemas } });
      const spread = [schemas['A'], schemas['B'], schemas['C']].filter((schema: any) => schema.allOf.length === length + 1);
      expect(spread).toHaveLength(written ? 3 : 2);
      expect(Object.values(schemas).map((schema: any) => schema.allOf.at(-1))).toEqual([{ $ref: '#/x' }, { $ref: '#/y' }, { $ref: '#/z' }]);
      if (!written) expect(Object.values(schemas)).toContainEqual({ allOf: [{ allOf: allOf(length) }, { $ref: expect.any(String) }] });
      expect(list).toEqual(allOf(length));
    }
  });

  it('reads an object that a schema and another part hold as a schema, in either order', () => {
    const wrapped = { allOf: [{ $ref: '#/components/schemas/Code' }], maxLength: 5 };
    const [before, after] = [{ ...code }, { ...code }];
    wrapReferenceSiblings({ info: before, components: { schemas: { A: before } } });
    wrapReferenceSiblings({ components: { schemas: { A: after } }, info: after });
    expect([before, after]).toEqual([wrapped, wrapped]);
  });

  it('leaves a $ref with only annotations beside it, a reference that is no schema, and data alone', () => {
    const document = {
      components: {
        schemas: {
          Described: { $ref: '#/x', description: 'd', summary: 's', title: 't', $comment: 'c', 'x-note': 1 },
          WithData: { type: 'object', default: { ...code }, examples: [{ ...code }], enum: [{ ...code }], 'x-a': { ...code } },
          NotARef: { $ref: 5, maxLength: 5 },
        },
        parameters: { p: { $ref: '#/components/parameters/q', required: true } },
      },
      paths: { '/p': { get: { responses: { 200: { $ref: '#/r', description: 'd' } } } } },
      'x-root': { schema: { ...code } },
    };
    const before = JSON.stringify(document);
    wrapReferenceSiblings(document);
    expect(JSON.stringify(document)).toBe(before);
  });
});
