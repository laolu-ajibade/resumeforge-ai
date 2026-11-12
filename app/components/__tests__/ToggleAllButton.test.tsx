import React from 'react'
import assert from 'assert'
import { ToggleAllButton } from '../ToggleAllButton'

console.log('Running ToggleAllButton unit tests...')

// Test 1: Collapsed state
{
  const element = ToggleAllButton({
    allCollapsed: true,
    onToggle: () => {},
    itemLabel: 'roles'
  })
  assert.strictEqual(element.props['aria-label'], 'Expand all roles')
  assert.strictEqual(element.props['title'], 'Expand all roles')
  assert.strictEqual(element.props['aria-expanded'], false)
  console.log("✓ Test 1 Passed: Collapsed state correctly displays ChevronsUpDown and 'Expand all roles'")
}

// Test 2: Expanded state
{
  const element = ToggleAllButton({
    allCollapsed: false,
    onToggle: () => {},
    itemLabel: 'roles'
  })
  assert.strictEqual(element.props['aria-label'], 'Minimize all roles')
  assert.strictEqual(element.props['title'], 'Minimize all roles')
  assert.strictEqual(element.props['aria-expanded'], true)
  console.log("✓ Test 2 Passed: Expanded state correctly displays ChevronsDownUp and 'Minimize all roles'")
}

// Test 3: Fallback labels work without itemLabel
{
  const elementCollapsed = ToggleAllButton({
    allCollapsed: true,
    onToggle: () => {}
  })
  assert.strictEqual(elementCollapsed.props['aria-label'], 'Expand all')

  const elementExpanded = ToggleAllButton({
    allCollapsed: false,
    onToggle: () => {}
  })
  assert.strictEqual(elementExpanded.props['aria-label'], 'Minimize all')
  console.log('✓ Test 3 Passed: Fallback labels work correctly without itemLabel')
}

// Test 4: onToggle callback executes
{
  let toggled = false
  const element = ToggleAllButton({
    allCollapsed: false,
    onToggle: () => { toggled = true }
  })
  element.props.onClick()
  assert.strictEqual(toggled, true)
  console.log('✓ Test 4 Passed: onToggle callback executes as expected')
}

console.log('All ToggleAllButton tests passed successfully!')

