import { escapeHtml, trimCollapse, safeSetHTML } from './textUtils';

console.log('=== Testing textUtils.ts ===\n');

console.log('Test 1: escapeHtml with script tag');
const test1Input = '<script>alert(1)</script>';
const test1Expected = '&lt;script&gt;alert(1)&lt;/script&gt;';
const test1Result = escapeHtml(test1Input);
console.log(`Input: "${test1Input}"`);
console.log(`Expected: "${test1Expected}"`);
console.log(`Result: "${test1Result}"`);
console.log(`PASS: ${test1Result === test1Expected ? '✓' : '✗'}\n`);

console.log('Test 2: escapeHtml with special characters');
const test2Input = 'Tom & Jerry "quotes"';
const test2Expected = 'Tom &amp; Jerry &quot;quotes&quot;';
const test2Result = escapeHtml(test2Input);
console.log(`Input: "${test2Input}"`);
console.log(`Expected: "${test2Expected}"`);
console.log(`Result: "${test2Result}"`);
console.log(`PASS: ${test2Result === test2Expected ? '✓' : '✗'}\n`);

console.log('Test 3: trimCollapse with multiple spaces and newlines');
const test3Input = '  hello   world  \n\n\n  test  ';
const test3Expected = 'hello world \n\n test';
const test3Result = trimCollapse(test3Input);
console.log(`Input: "${test3Input}"`);
console.log(`Expected: "${test3Expected}"`);
console.log(`Result: "${test3Result}"`);
console.log(`PASS: ${test3Result === test3Expected ? '✓' : '✗'}\n`);

console.log('Test 4: safeSetHTML removes scripts and onclick');
const div = document.createElement('div');
const test4Input = "<p onclick='bad()'>text</p><script>bad()</script>";
safeSetHTML(div, test4Input);
const hasScript = div.querySelector('script') !== null;
const hasOnclick = div.querySelector('[onclick]') !== null;
const hasText = div.textContent?.includes('text') || false;
console.log(`Input: "${test4Input}"`);
console.log(`Script removed: ${!hasScript ? '✓' : '✗'}`);
console.log(`Onclick removed: ${!hasOnclick ? '✓' : '✗'}`);
console.log(`Text preserved: ${hasText ? '✓' : '✗'}`);
console.log(`PASS: ${!hasScript && !hasOnclick && hasText ? '✓' : '✗'}\n`);

console.log('=== All tests completed ===');
