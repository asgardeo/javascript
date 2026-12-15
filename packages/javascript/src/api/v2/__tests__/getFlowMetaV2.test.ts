/**
 * Copyright (c) 2026, WSO2 LLC. (https://www.wso2.com).
 *
 * WSO2 LLC. licenses this file to you under the Apache License,
 * Version 2.0 (the "License"); you may not use this file except
 * in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied. See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

import {beforeEach, describe, expect, it, vi} from 'vitest';
import AsgardeoAPIError from '../../../errors/AsgardeoAPIError';
import {FlowMetaType, FlowMetadataResponse} from '../../../models/v2/flow-meta-v2';
import getFlowMetaV2 from '../getFlowMetaV2';

describe('getFlowMetaV2', (): void => {
  beforeEach((): void => {
    vi.resetAllMocks();
  });

  const mockResponse: FlowMetadataResponse = {
    design: {
      layout: {},
      theme: {},
    },
    i18n: {
      language: 'en',
      languages: ['en', 'fr'],
      totalResults: 2,
      translations: {
        auth: {
          'login.title': 'Welcome',
        },
      },
    },
    isRegistrationFlowEnabled: true,
  };

  it('should fetch i18n-only metadata when type and id are omitted', async (): Promise<void> => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(mockResponse),
      ok: true,
    });

    const baseUrl = 'https://localhost:8090';

    const result = await getFlowMetaV2({
      baseUrl,
      language: 'en',
      namespace: 'auth',
    });

    expect(fetch).toHaveBeenCalledWith(
      `${baseUrl}/flow/meta?language=en&namespace=auth`,
      expect.objectContaining({
        headers: {
          Accept: 'application/json',
        },
        method: 'GET',
      }),
    );

    expect(result).toEqual(mockResponse);
  });

  it('should use the provided URL instead of baseUrl', async (): Promise<void> => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(mockResponse),
      ok: true,
    });

    const url = 'https://custom.example.com/flow/meta';
    const baseUrl = 'https://localhost:8090';

    await getFlowMetaV2({
      baseUrl,
      url,
    });

    expect(fetch).toHaveBeenCalledWith(
      `${url}?`,
      expect.objectContaining({
        method: 'GET',
      }),
    );
  });

  it('should include all provided query parameters', async (): Promise<void> => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(mockResponse),
      ok: true,
    });

    const baseUrl = 'https://localhost:8090';

    await getFlowMetaV2({
      baseUrl,
      id: 'app-123',
      language: 'fr-CA',
      namespace: 'auth',
      type: FlowMetaType.App,
    });

    expect(fetch).toHaveBeenCalledWith(
      `${baseUrl}/flow/meta?id=app-123&type=APP&language=fr-CA&namespace=auth`,
      expect.objectContaining({
        method: 'GET',
      }),
    );
  });

  it('should include custom headers', async (): Promise<void> => {
    global.fetch = vi.fn().mockResolvedValue({
      json: () => Promise.resolve(mockResponse),
      ok: true,
    });

    await getFlowMetaV2({
      baseUrl: 'https://localhost:8090',
      headers: {
        Authorization: 'Bearer test-token',
        'X-Custom-Header': 'custom-value',
      },
    });

    expect(fetch).toHaveBeenCalledWith(
      'https://localhost:8090/flow/meta?',
      expect.objectContaining({
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer test-token',
          'X-Custom-Header': 'custom-value',
        },
        method: 'GET',
      }),
    );
  });

  it('should throw AsgardeoAPIError for HTTP errors', async (): Promise<void> => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      text: () => Promise.resolve('Flow metadata not found'),
    });

    const error = await getFlowMetaV2({
      baseUrl: 'https://localhost:8090',
    }).catch((e: AsgardeoAPIError) => e);

    expect(error).toBeInstanceOf(AsgardeoAPIError);
    expect(error.code).toBe('getFlowMetaV2-ResponseError-001');
    expect(error.statusCode).toBe(404);
  });

  it('should handle network errors', async (): Promise<void> => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));

    await expect(
      getFlowMetaV2({
        baseUrl: 'https://localhost:8090',
      }),
    ).rejects.toThrow('Network error: Network failure');
  });
});
