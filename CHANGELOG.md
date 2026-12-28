## [1.1.0] - 2026-12-28

### Added
- `escapeUnsafeCharacters(text)` writes the characters a terminal obeys or a reader cannot see, and lone surrogates, as `\uXXXX`. For document text in a message of your own.

### Changed
- `describeValue`, `jsonPointer` and `appendPointer` escape every control, format, separator and invisible character, also those past U+FFFF: a soft hyphen, tag characters and fillers were shown as nothing. An emoji, the flag of a country and a keycap stay as they are. `UNSAFE_CHARACTER_CLASS` holds the characters up to U+FFFF.
- A Swagger 2.0 response key that is no status from 100 to 599 is not converted, with `SWAGGER_NOT_CONVERTED`. OpenAPI 3.0 has no such key.
- `upgradeSwagger2` converts a map or list of schemas once, however many schemas share it, and the results share it too. What is written out again for each schema counts towards the 1,000,000 entries of a conversion.
- Where many schemas share an `allOf` of more than 64 members beside a `$ref`, the list stays shared, as one nested member. It means the same.

### Fixed
- `wrapReferenceSiblings` keeps the keywords beside a `$ref` in a schema whose name starts with `x-`.
- `securitySchemeProblem`, `pathTemplateNames` and `appendPointer` answer for a value of any type.

## [1.0.1] - 2026-12-26

### Security
- `upgradeSwagger2` is bounded for a document whose places share objects, too. An object that is read again counts towards the limit of a conversion, each time but the first. A small document could take seconds and hundreds of megabytes.

## [1.0.0] - 2026-11-24

### Added
- Types for Swagger 2.0 and OpenAPI 3.0, 3.1 and 3.2 (`OAS20`, `OAS30`, `OAS31`, `OAS32`), the cross-version unions (`OpenAPIDocument`, `OperationObject`, ...) and `WithExtensions`.
- Version detection and profiles: `detectSpecVersion`, `isSwagger2`, `SPEC_PROFILES`, `SPEC_FEATURES`, `resolveOperationLayout`.
- The operations of a Path Item as the declared version defines them: `listOperations`, `getOperation`, `STANDARD_METHODS`, `HTTPMethod`.
- Swagger 2.0 to OpenAPI 3.0.3 conversion: `upgradeSwagger2`.
- `isReferenceObject`, `wrapReferenceSiblings`, `readParameterName`, and the diagnostics helpers (`SPEC_DIAGNOSTIC_CODES`, `jsonPointer`, `describeValue`).

### Security
- The Swagger 2.0 converter groups its findings in one linear pass (CodeQL `js/polynomial-redos`).

## [0.0.1] - 2026-11-24

Reserves the package name. Exports nothing yet.
