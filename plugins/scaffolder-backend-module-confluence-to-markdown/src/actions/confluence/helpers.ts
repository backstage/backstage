/*
 * Copyright 2023 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { resolveSafeChildPath } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { ResponseError, ConflictError } from '@backstage/errors';
import fs from 'fs-extra';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

interface Links {
  webui: string;
  download: string;
  thumbnail: string;
  self: string;
}

interface Metadata {
  mediaType: string;
}

export interface Result {
  id: string;
  type: string;
  status: string;
  title: string;
  metadata: Metadata;
  _links: Links;
}

export interface Results {
  results: Result[];
}

export interface ConfluencePage {
  id: string;
  html: string;
  attachments: Results;
}

export type LocalConfluenceConfig = {
  baseUrl: string;
  auth: string;
  token?: string;
  email?: string;
  username?: string;
  password?: string;
};

export const getConfluenceConfig = (config: Config) => {
  const confluenceConfig = {
    baseUrl: config.getString('confluence.baseUrl'),
    auth: config.getOptionalString('confluence.auth.type') ?? 'bearer',
    token: config.getOptionalString('confluence.auth.token'),
    email: config.getOptionalString('confluence.auth.email'),
    username: config.getOptionalString('confluence.auth.username'),
    password: config.getOptionalString('confluence.auth.password'),
  };

  if (
    (confluenceConfig.auth === 'basic' || confluenceConfig.auth === 'bearer') &&
    !confluenceConfig.token
  ) {
    throw new Error(
      `No token provided for the configured '${confluenceConfig.auth}' auth method`,
    );
  }

  if (confluenceConfig.auth === 'basic' && !confluenceConfig.email) {
    throw new Error(
      `No email provided for the configured '${confluenceConfig.auth}' auth method`,
    );
  }

  if (
    confluenceConfig.auth === 'userpass' &&
    (!confluenceConfig.username || !confluenceConfig.password)
  ) {
    throw new Error(
      `No username/password provided for the configured '${confluenceConfig.auth}' auth method`,
    );
  }

  return confluenceConfig;
};

export const getAuthorizationHeaderValue = (config: LocalConfluenceConfig) => {
  switch (config.auth) {
    case 'bearer':
      return `Bearer ${config.token}`;
    case 'basic': {
      const buffer = Buffer.from(`${config.email}:${config.token}`, 'utf8');
      return `Basic ${buffer.toString('base64')}`;
    }
    case 'userpass': {
      const buffer = Buffer.from(
        `${config.username}:${config.password}`,
        'utf8',
      );
      return `Basic ${buffer.toString('base64')}`;
    }
    default:
      throw new Error(`Unknown auth method '${config.auth}' provided`);
  }
};

export const readFileAsString = async (fileDir: string) => {
  const content = await fs.readFile(fileDir, 'utf-8');
  return content.toString();
};

export const fetchConfluence = async (
  relativeUrl: string,
  config: LocalConfluenceConfig,
) => {
  const baseUrl = config.baseUrl;
  const authHeaderValue = getAuthorizationHeaderValue(config);
  const url = `${baseUrl}${relativeUrl}`;
  const response: Response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: authHeaderValue,
    },
  });
  if (!response.ok) {
    throw await ResponseError.fromResponse(response);
  }

  return response.json();
};

const fetchConfluenceResponse = async (
  relativeUrl: string,
  config: LocalConfluenceConfig,
) => {
  return fetch(`${config.baseUrl}${relativeUrl}`, {
    method: 'GET',
    headers: {
      Authorization: getAuthorizationHeaderValue(config),
    },
  });
};

type V2Attachment = {
  id: string;
  status: string;
  title: string;
  mediaType: string;
  _links?: { webui?: string };
};

const fetchConfluencePageV1 = async (
  spacekey: string,
  title: string,
  config: LocalConfluenceConfig,
): Promise<ConfluencePage | undefined> => {
  const doc = await fetchConfluence(
    `/rest/api/content?title=${title}&spaceKey=${spacekey}&expand=body.export_view`,
    config,
  );
  if (doc.results.length === 0) {
    return undefined;
  }
  const page = doc.results[0];
  const attachments = await fetchConfluence(
    `/rest/api/content/${page.id}/child/attachment`,
    config,
  );
  return {
    id: page.id,
    html: page.body.export_view.value,
    attachments,
  };
};

// Values are taken from the page URL path, where they may be percent-encoded
const decodePathSegment = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

// Titles are taken from the page URL, where spaces are encoded as `+`
const decodeTitle = (title: string) =>
  decodePathSegment(title.replace(/\+/g, ' '));

// Confluence Cloud has removed many of the v1 REST API endpoints, so the v2 API
// is used when available. Confluence Data Center and Server only provide the v1
// API, which is detected by the v2 space lookup returning a 404.
export const fetchConfluencePage = async (
  spacekey: string,
  title: string,
  config: LocalConfluenceConfig,
  urlPageId?: string,
): Promise<ConfluencePage | undefined> => {
  const spacesResponse = await fetchConfluenceResponse(
    `/api/v2/spaces?keys=${encodeURIComponent(decodePathSegment(spacekey))}`,
    config,
  );

  if (spacesResponse.status === 404) {
    return fetchConfluencePageV1(spacekey, title, config);
  }
  if (!spacesResponse.ok) {
    throw await ResponseError.fromResponse(spacesResponse);
  }

  const spaces = await spacesResponse.json();
  const spaceId = spaces.results?.[0]?.id;
  if (!spaceId) {
    return undefined;
  }

  // The page ID is part of `/spaces/` URLs, so it can be used directly and
  // keeps working after the page is renamed
  let pageId = urlPageId;
  if (!pageId) {
    const pages = await fetchConfluence(
      `/api/v2/pages?space-id=${spaceId}&title=${encodeURIComponent(
        decodeTitle(title),
      )}`,
      config,
    );
    pageId = pages.results?.[0]?.id;
    if (!pageId) {
      return undefined;
    }
  }

  const page = await fetchConfluence(
    `/api/v2/pages/${pageId}?body-format=export_view`,
    config,
  );

  const attachments: Result[] = [];
  let next: string | undefined = `/api/v2/pages/${pageId}/attachments`;
  while (next) {
    const response = await fetchConfluence(next, config);
    for (const attachment of response.results as V2Attachment[]) {
      attachments.push({
        id: attachment.id,
        type: 'attachment',
        status: attachment.status,
        title: attachment.title,
        metadata: { mediaType: attachment.mediaType },
        _links: {
          // The download links returned by the API respond with 401 for API
          // token authentication, see
          // https://jira.atlassian.com/browse/CONFCLOUD-84472
          download: `/rest/api/content/${pageId}/child/attachment/${attachment.id}/download`,
          webui: attachment._links?.webui ?? '',
          thumbnail: '',
          self: '',
        },
      });
    }
    // The next link is relative to the site root and already includes the
    // context path, for example /wiki/api/v2/...
    const nextLink: string | undefined = response._links?.next;
    next = nextLink
      ? nextLink.replace(/^.*?\/api\/v2\//, '/api/v2/')
      : undefined;
  }

  return {
    id: page.id,
    html: page.body.export_view.value,
    attachments: { results: attachments },
  };
};

export const getAndWriteAttachments = async (
  arr: Results,
  docsDir: string,
  config: LocalConfluenceConfig,
) => {
  const productArr: string[][] = [];
  const baseUrl = config.baseUrl;
  const authHeaderValue = getAuthorizationHeaderValue(config);
  const attachmentDir = resolveSafeChildPath(docsDir, 'img');
  await Promise.all(
    await arr.results.map(async (result: Result) => {
      const downloadLink = result._links?.download;
      if (!downloadLink) {
        throw new ConflictError(
          `No download link found for attachment '${result.title}'`,
        );
      }
      const downloadTitle = result.title.replace(/ /g, '-');
      if (result.metadata.mediaType !== 'application/gliffy+json') {
        productArr.push([result.title.replace(/ /g, '%20'), downloadTitle]);
      }
      const url = `${baseUrl}${downloadLink}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: authHeaderValue,
        },
      });
      if (!res.ok) {
        throw await ResponseError.fromResponse(res);
      } else if (res.body !== null) {
        const attachmentPath = resolveSafeChildPath(
          attachmentDir,
          downloadTitle,
        );
        // TODO(freben): This cast is sketchy, but for some reason the node types don't quite line up here
        // https://stackoverflow.com/questions/44672942/stream-response-to-file-using-fetch-api-and-fs-createwritestream/73879265#73879265
        await pipeline(
          Readable.fromWeb(res.body as any),
          fs.createWriteStream(attachmentPath),
        );
      } else {
        throw new ConflictError(
          'No Body on the response. Can not save images from Confluence Doc',
        );
      }
    }),
  );
  return productArr;
};

export const createConfluenceVariables = (url: string) => {
  let spacekey: string | undefined = undefined;
  let title: string | undefined = undefined;
  let pageId: string | undefined = undefined;
  let titleWithSpaces: string | undefined = '';
  const params = new URL(url);
  const pathParts = params.pathname.split('/').filter(Boolean);

  if (pathParts.includes('display')) {
    // /display/<SPACEKEY>/<TITLE>
    const idx = pathParts.indexOf('display');
    spacekey = pathParts[idx + 1];
    title = pathParts[idx + 2];
  } else if (pathParts.includes('spaces')) {
    // /spaces/<SPACEKEY>/pages/<PAGEID>/<TITLE>
    const idx = pathParts.indexOf('spaces');
    spacekey = pathParts[idx + 1];
    title = pathParts[pathParts.length - 1];
    const id = pathParts[idx + 3];
    if (pathParts[idx + 2] === 'pages' && /^\d+$/.test(id ?? '')) {
      pageId = id;
    }
  } else {
    throw new Error(
      'The Url format for Confluence is incorrect. Acceptable format is `<CONFLUENCE_BASE_URL>/display/<SPACEKEY>/<PAGE+TITLE>` or `<CONFLUENCE_BASE_URL>/spaces/<SPACEKEY>/pages/<PAGEID>/<PAGE+TITLE>`',
    );
  }

  titleWithSpaces = title?.replace(/\+/g, ' ');
  return { spacekey, title, titleWithSpaces, pageId };
};
