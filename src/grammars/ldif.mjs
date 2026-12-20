/** TextMate grammar for LDIF (RFC 2849). Shiki does not bundle this language. */
export default {
  name: 'ldif',
  scopeName: 'source.ldif',
  displayName: 'LDIF',
  fileTypes: ['ldif'],
  patterns: [
    { include: '#comment' },
    { include: '#continuation' },
    { include: '#attribute' },
  ],
  repository: {
    comment: {
      name: 'comment.line.number-sign.ldif',
      match: '^#.*$',
    },
    continuation: {
      name: 'string.unquoted.ldif',
      match: '^ .*$',
    },
    attribute: {
      // AttributeType, optional ";option", then ":", "::", or ":<".
      match:
        '^([A-Za-z][A-Za-z0-9-]*|[0-9]+(?:\\.[0-9]+)+)((?:;[A-Za-z0-9-]+)*)(:[:<]?)(?: )?(.*)$',
      captures: {
        1: { name: 'entity.name.tag.ldif' },
        2: { name: 'storage.modifier.ldif' },
        3: { name: 'punctuation.separator.key-value.ldif' },
        4: { name: 'string.unquoted.ldif' },
      },
    },
  },
};
