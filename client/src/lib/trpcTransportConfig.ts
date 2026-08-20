/**
 * Keep dashboard startup calls small enough for the preview/proxy transport.
 * The batch link splits requests by item count and URL size, so one slow or
 * optional module cannot make the whole Admin Portal appear offline.
 */
export const trpcBatchOptions = {
  maxItems: 4,
  maxURLLength: 8_000,
} as const;
