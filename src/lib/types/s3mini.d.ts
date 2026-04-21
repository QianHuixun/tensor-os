declare module 's3mini' {
  interface S3MiniConfig {
    accessKeyId: string;
    secretAccessKey: string;
    endpoint: string;
    region: string;
  }

  interface PutObjectResponse {
    ok: boolean;
    statusText: string;
  }

  class S3Mini {
    constructor(config: S3MiniConfig);
    putObject(key: string, content: Buffer | string, contentType?: string): Promise<PutObjectResponse>;
    deleteObject(key: string): Promise<boolean>;
  }

  export default S3Mini;
}

declare class s3mini {
    /**
     * Creates an instance of the S3 class.
     *
     * @constructor
     * @param {Object} config - Configuration options for the S3 instance.
     * @param {string} config.accessKeyId - The access key ID for authentication.
     * @param {string} config.secretAccessKey - The secret access key for authentication.
     * @param {string} config.endpoint - The endpoint URL of the S3-compatible service.
     * @param {string} [config.region='auto'] - The region of the S3 service.
     * @param {number} [config.requestSizeInBytes=8388608] - The request size of a single request in bytes (AWS S3 is 8MB).
     * @param {number} [config.requestAbortTimeout=undefined] - The timeout in milliseconds after which a request should be aborted (careful on streamed requests).
     * @param {Object} [config.logger=null] - A logger object with methods like info, warn, error.
     * @throws {TypeError} Will throw an error if required parameters are missing or of incorrect type.
     */
    private accessKeyId;
    private secretAccessKey;
    private endpoint;
    private region;
    private requestSizeInBytes;
    private requestAbortTimeout?;
    private logger?;
    private signingKeyDate?;
    private signingKey?;
    constructor({ accessKeyId, secretAccessKey, endpoint, region, requestSizeInBytes, requestAbortTimeout, logger, }: S3Config);
    private _sanitize;
    private _log;
    private _validateConstructorParams;
    private _ensureValidUrl;
    private _validateMethodIsGetOrHead;
    private _checkKey;
    private _checkDelimiter;
    private _checkPrefix;
    private _checkOpts;
    private _filterIfHeaders;
    private _validateUploadPartParams;
    private _sign;
    private _buildCanonicalHeaders;
    private _buildCanonicalRequest;
    private _buildCredentialScope;
    private _buildStringToSign;
    private _calculateSignature;
    private _buildAuthorizationHeader;
    private _signedRequest;
    getProps(): S3Config;
    setProps(props: S3Config): void;
    sanitizeETag(etag: string): string;
    createBucket(): Promise<boolean>;
    bucketExists(): Promise<boolean>;
    listObjects(delimiter?: string, prefix?: string, maxKeys?: number, opts?: Record<string, unknown>): Promise<object[] | null>;
    listMultipartUploads(delimiter?: string, prefix?: string, method?: HttpMethod, opts?: Record<string, string | number | boolean | undefined>): Promise<ListMultipartUploadSuccess | MultipartUploadError>;
    getObject(key: string, opts?: Record<string, unknown>): Promise<string | null>;
    getObjectResponse(key: string, opts?: Record<string, unknown>): Promise<Response | null>;
    getObjectArrayBuffer(key: string, opts?: Record<string, unknown>): Promise<ArrayBuffer | null>;
    getObjectJSON<T = unknown>(key: string, opts?: Record<string, unknown>): Promise<T | null>;
    getObjectWithETag(key: string, opts?: Record<string, unknown>): Promise<{
        etag: string | null;
        data: ArrayBuffer | null;
    }>;
    getObjectRaw(key: string, wholeFile?: boolean, rangeFrom?: number, rangeTo?: number, opts?: Record<string, unknown>): Promise<Response>;
    getContentLength(key: string): Promise<number>;
    objectExists(key: string, opts?: Record<string, unknown>): Promise<ExistResponseCode>;
    getEtag(key: string, opts?: Record<string, unknown>): Promise<string | null>;
    putObject(key: string, data: string | Buffer, fileType?: string): Promise<Response>;
    getMultipartUploadId(key: string, fileType?: string): Promise<string>;
    uploadPart(key: string, uploadId: string, data: Buffer | string, partNumber: number, opts?: Record<string, unknown>): Promise<UploadPart>;
    completeMultipartUpload(key: string, uploadId: string, parts: Array<UploadPart>): Promise<CompleteMultipartUploadResult>;
    abortMultipartUpload(key: string, uploadId: string): Promise<object>;
    private _buildCompleteMultipartUploadXml;
    deleteObject(key: string): Promise<boolean>;
    private _sendRequest;
    private _handleErrorResponse;
    private _buildCanonicalQueryString;
    private _getSignatureKey;
}