import {DEFAULT_TIMEOUT} from './config.js'
import {leakChecks} from './leakChecks.js'
import {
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
} from './utils.js'

const elements = {}

window.addEventListener('load', () => {
    console.log('%cSherleak', 'color: black; font-size: x-large')

    cacheElements()
    bindEvents()
    initializeTests()
    applyQueryParams()
    setNavigatorVersion()
    updateSummary()
})

window.addEventListener('beforeunload', () => {
    closePopup()
})

const cacheElements = () => {
    elements.appVersionField = document.getElementById('appVersionField')
    elements.compareForm = document.getElementById('compareForm')
    elements.differentCount = document.getElementById('differentCount')
    elements.errorCount = document.getElementById('errorCount')
    elements.idleCount = document.getElementById('idleCount')
    elements.leakTable = document.getElementById('leakTable')
    elements.resetResultsBtn = document.getElementById('resetResultsBtn')
    elements.runComparisonBtn = document.getElementById('runComparisonBtn')
    elements.sameCount = document.getElementById('sameCount')
    elements.statusMessage = document.getElementById('statusMessage')
    elements.targetUrlA = document.getElementById('targetUrlA')
    elements.targetUrlB = document.getElementById('targetUrlB')
    elements.urlAInput = document.getElementById('urlAInput')
    elements.urlBInput = document.getElementById('urlBInput')
}

const bindEvents = () => {
    elements.compareForm.addEventListener('submit', handleCompare)
    elements.resetResultsBtn.addEventListener('click', resetResults)
}

const initializeTests = () => {
    elements.leakTable.innerHTML = ''

    leakChecks.forEach((test, index) => {
        test.test_result = {res0: NOT_RUN_RESULT, res1: NOT_RUN_RESULT}

        const row = elements.leakTable.insertRow()
        const indexCell = row.insertCell()
        const techniqueCell = row.insertCell()
        const categoryCell = row.insertCell()
        const statusCell = row.insertCell()
        const url0Cell = row.insertCell()
        const url1Cell = row.insertCell()
        const sourceCell = row.insertCell()

        indexCell.innerText = `${index + 1}`

        const title = document.createElement('div')
        title.className = 'technique-name'
        title.innerText = test.test_name

        const description = document.createElement('small')
        description.className = 'technique-description'
        description.innerText = test.test_description

        techniqueCell.appendChild(title)
        techniqueCell.appendChild(description)

        categoryCell.innerText = test.test_category

        const badge = document.createElement('span')
        badge.className = 'badge badge-secondary'
        statusCell.appendChild(badge)

        url0Cell.className = 'result-cell'
        url1Cell.className = 'result-cell'

        const sourceLink = document.createElement('a')
        sourceLink.href = test.test_file
        sourceLink.innerText = 'Source'
        sourceLink.target = '_blank'
        sourceLink.rel = 'noopener noreferrer'
        sourceCell.appendChild(sourceLink)

        test.test_row = row
        test.test_status_badge = badge
        test.test_res0_cell = url0Cell
        test.test_res1_cell = url1Cell

        renderTestResult(test)
    })
}

const handleCompare = async (event) => {
    event.preventDefault()

    clearValidation()

    const url0 = elements.urlAInput.value.trim()
    const url1 = elements.urlBInput.value.trim()

    if (!isValidUrl(url0) || !isValidUrl(url1)) {
        if (!isValidUrl(url0)) {
            elements.urlAInput.classList.add('is-invalid')
        }
        if (!isValidUrl(url1)) {
            elements.urlBInput.classList.add('is-invalid')
        }
        setStatusMessage('Enter two valid http(s) URLs before running the checks.', 'danger')
        return
    }

    updateTargetSummary(url0, url1)
    syncQuery(url0, url1)

    leakChecks.forEach((test) => {
        test.test_result = {res0: NOT_RUN_RESULT, res1: NOT_RUN_RESULT}
        renderTestResult(test)
    })

    setRunningState(true)
    setStatusMessage(`Running ${leakChecks.length} leak checks...`, 'primary')
    updateSummary()

    for (let index = 0; index < leakChecks.length; index++) {
        const test = leakChecks[index]
        test.test_result = {res0: RUNNING_RESULT, res1: RUNNING_RESULT}
        renderTestResult(test)
        updateSummary()
        setStatusMessage(`Running ${index + 1}/${leakChecks.length}: ${test.test_name}`, 'primary')

        test.test_result = await runPair(test, url0, url1)
        renderTestResult(test)
        updateSummary()
    }

    closePopup()
    setRunningState(false)

    const counts = getSummaryCounts()
    setStatusMessage(
        `Finished ${leakChecks.length} checks. ${counts.different} check(s) detected a difference.`,
        'success'
    )
}

const runPair = async (test, url0, url1) => {
    const res0 = await runSingle(test, url0)
    const res1 = await runSingle(test, url1)
    return {res0, res1}
}

const runSingle = async (test, url) => {
    const timeout = test.test_timeout || DEFAULT_TIMEOUT

    try {
        if (test.test_needsWindow) {
            ensurePopup()
        }

        return await timeoutPromise(
            timeout,
            new Error(TIMEOUT_RESULT),
            Promise.resolve(test.test_function(url))
        )
    } catch (error) {
        const message = error && error.message ? error.message : String(error)
        if (message === TIMEOUT_RESULT) {
            return TIMEOUT_RESULT
        }
        return `Error: ${message}`
    }
}

const ensurePopup = () => {
    if (!window.WW || window.WW.closed) {
        window.WW = openPopup()
    }

    if (!window.WW) {
        throw new Error('Popup blocked. Allow popups to run popup-based checks.')
    }
}

const renderTestResult = (test) => {
    const summary = compareResults(test.test_result)

    test.test_status_badge.className = `badge badge-${summary.className}`
    test.test_status_badge.innerText = summary.label

    colorRow(test.test_row, summary.className)
    renderResultCell(test.test_res0_cell, test.test_result.res0)
    renderResultCell(test.test_res1_cell, test.test_result.res1)
}

const renderResultCell = (cell, result) => {
    const fullText = normalizeResult(result)
    cell.innerText = truncateText(fullText)
    cell.title = fullText
}

const colorRow = (row, className) => {
    row.classList.remove('table-active', 'table-danger', 'table-success', 'table-warning')

    if (className === 'danger') {
        row.classList.add('table-danger')
        return
    }

    if (className === 'success') {
        row.classList.add('table-success')
        return
    }

    if (className === 'warning') {
        row.classList.add('table-warning')
        return
    }

    row.classList.add('table-active')
}

const resetResults = () => {
    closePopup()
    clearValidation()
    setRunningState(false)

    leakChecks.forEach((test) => {
        test.test_result = {res0: NOT_RUN_RESULT, res1: NOT_RUN_RESULT}
        renderTestResult(test)
    })

    updateSummary()
    setStatusMessage('Results cleared. Enter two URLs and run the checks.', 'muted')
}

const clearValidation = () => {
    elements.urlAInput.classList.remove('is-invalid')
    elements.urlBInput.classList.remove('is-invalid')
}

const setRunningState = (running) => {
    elements.runComparisonBtn.disabled = running
    elements.resetResultsBtn.disabled = running
    elements.urlAInput.disabled = running
    elements.urlBInput.disabled = running
    elements.runComparisonBtn.innerText = running ? 'Running...' : 'Run All Checks'
}

const updateSummary = () => {
    const counts = getSummaryCounts()
    elements.differentCount.innerText = `Difference detected: ${counts.different}`
    elements.sameCount.innerText = `Same result: ${counts.same}`
    elements.errorCount.innerText = `Same failure: ${counts.error}`

    const idleLabel = counts.running > 0
        ? `Running: ${counts.running}`
        : `Not run: ${counts.idle}`
    elements.idleCount.innerText = idleLabel
}

const getSummaryCounts = () => {
    const counts = {
        different: 0,
        error: 0,
        idle: 0,
        running: 0,
        same: 0
    }

    leakChecks.forEach((test) => {
        const summary = compareResults(test.test_result)
        counts[summary.kind] += 1
    })

    return counts
}

const updateTargetSummary = (url0 = '', url1 = '') => {
    elements.targetUrlA.innerText = url0 || 'Not set'
    elements.targetUrlB.innerText = url1 || 'Not set'
}

const applyQueryParams = () => {
    const params = new URLSearchParams(window.location.search)
    const url0 = params.get('url0') || ''
    const url1 = params.get('url1') || ''

    elements.urlAInput.value = url0
    elements.urlBInput.value = url1
    updateTargetSummary(url0, url1)
}

const syncQuery = (url0, url1) => {
    const nextUrl = new URL(window.location.href)

    nextUrl.searchParams.set('url0', url0)
    nextUrl.searchParams.set('url1', url1)

    window.history.replaceState({}, '', nextUrl)
}

const setNavigatorVersion = (value = navigator.userAgent) => {
    elements.appVersionField.innerText = value
}

const setStatusMessage = (message, tone = 'muted') => {
    elements.statusMessage.className = `small text-${tone}`
    elements.statusMessage.innerText = message
}
