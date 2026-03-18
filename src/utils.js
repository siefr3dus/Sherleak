const NOT_RUN_RESULT = 'Not run'
const RUNNING_RESULT = 'Running...'
const TIMEOUT_RESULT = 'Timed Out!'

const normalizeResult = (result) => {
    if (result === undefined) {
        return 'undefined'
    }
    if (result === null) {
        return 'null'
    }
    if (typeof result === 'string') {
        return result
    }
    if (typeof result === 'number' || typeof result === 'boolean' || typeof result === 'bigint') {
        return String(result)
    }

    try {
        return JSON.stringify(result)
    } catch (error) {
        return String(result)
    }
}

const truncateText = (result, maxLength = 140) => {
    const text = normalizeResult(result)
    if (text.length <= maxLength) {
        return text
    }
    return `${text.slice(0, maxLength - 3)}...`
}

const isFailureResult = (result) => {
    const normalized = normalizeResult(result)
    return normalized === TIMEOUT_RESULT || normalized.startsWith('Error: ')
}

const compareResults = (testResult = {}) => {
    const res0 = normalizeResult(testResult.res0)
    const res1 = normalizeResult(testResult.res1)

    if (res0 === NOT_RUN_RESULT && res1 === NOT_RUN_RESULT) {
        return {kind: 'idle', label: 'Not run', className: 'secondary'}
    }

    if (res0 === RUNNING_RESULT || res1 === RUNNING_RESULT) {
        return {kind: 'running', label: 'Running', className: 'secondary'}
    }

    if (res0 !== res1) {
        return {kind: 'different', label: 'Difference detected', className: 'danger'}
    }

    if (isFailureResult(res0) || isFailureResult(res1)) {
        return {kind: 'error', label: 'Same failure', className: 'warning'}
    }

    return {kind: 'same', label: 'Same result', className: 'success'}
}

const isValidUrl = (value) => {
    try {
        const url = new URL(value)
        return url.protocol === 'http:' || url.protocol === 'https:'
    } catch (error) {
        return false
    }
}

const timeoutPromise = (timeoutMs, error, promise) => {
    return new Promise((resolve, reject) => {
        const timeoutId = setTimeout(() => reject(error), timeoutMs)

        Promise.resolve(promise).then(
            (result) => {
                clearTimeout(timeoutId)
                resolve(result)
            },
            (reason) => {
                clearTimeout(timeoutId)
                reject(reason)
            }
        )
    })
}

const openPopup = () => {
    return window.open(
        '/blank.html',
        'targetWindow',
        `toolbar=no,location=no,status=no,menubar=no,scrollbars=no,resizable=yes,left=${screen.width - 250},width=250,height=250`
    )
}

const closePopup = () => {
    if (window.WW && !window.WW.closed) {
        window.WW.close()
    }
    window.WW = null
}

export {
    NOT_RUN_RESULT,
    RUNNING_RESULT,
    TIMEOUT_RESULT,
    closePopup,
    compareResults,
    isValidUrl,
    normalizeResult,
    openPopup,
    timeoutPromise,
    truncateText
}
