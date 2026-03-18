const DEFAULT_TIMEOUT = 5000
const FALLBACK_ORIGIN = 'http://localhost'

const normalizeBaseUrl = (value) => value.endsWith('/') ? value : `${value}/`

const runtimeUrl = typeof window === 'undefined'
    ? new URL(FALLBACK_ORIGIN)
    : new URL(window.location.href)

const runtimeConfig = typeof window !== 'undefined' && window.XSINATOR_CONFIG
    ? window.XSINATOR_CONFIG
    : {}

const TEST_URL = normalizeBaseUrl(runtimeConfig.helperOrigin || runtimeUrl.origin)
const CROSS_ORIGIN_HELPER_URL = normalizeBaseUrl(runtimeConfig.crossOriginHelperOrigin || TEST_URL)

const wsProtocol = runtimeUrl.protocol === 'https:' ? 'wss:' : 'ws:'
const wsOrigin = `${wsProtocol}//${runtimeUrl.host}`

const HELPER_WS_URL = runtimeConfig.websocketHelperUrl || `${wsOrigin}/ws`
const HELPER_WS_SLEEP_URL = runtimeConfig.websocketSleepUrl || `${wsOrigin}/5sleep`
const HELPER_3S_SLEEP_URL = runtimeConfig.sleep3HelperUrl || `${TEST_URL}3sleep`
const MAX_REDIRECT_HELPER_URL = runtimeConfig.maxRedirectHelperUrl || `${TEST_URL}testcases/files/maxredirect.php`
const CROSS_ORIGIN_WEBSOCKET_HELPER_URL = runtimeConfig.crossOriginWebsocketHelperUrl
    || `${CROSS_ORIGIN_HELPER_URL}testcases/tests/websocket.php?1`

export {
    CROSS_ORIGIN_WEBSOCKET_HELPER_URL,
    DEFAULT_TIMEOUT,
    HELPER_3S_SLEEP_URL,
    HELPER_WS_SLEEP_URL,
    HELPER_WS_URL,
    MAX_REDIRECT_HELPER_URL,
    TEST_URL
}
