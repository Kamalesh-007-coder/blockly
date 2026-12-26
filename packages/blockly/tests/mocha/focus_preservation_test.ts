/**
 * @license
 * Copyright 2026 Raspberry Pi Foundation
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from '#core/blockly.js';
import {assert} from 'chai';
import type sinon from 'sinon';
import {
  DEFAULT_INJECT_OPTIONS,
  sharedTestSetup,
  sharedTestTeardown,
} from './test_helpers/setup_teardown.js';

suite('Focus preservation across delayed DOM moves', function () {
  let clock: sinon.SinonFakeTimers;
  let workspace: Blockly.WorkspaceSvg;

  setup(function (this: Mocha.Context) {
    ({clock} = sharedTestSetup.call(this));
    workspace = Blockly.inject('blocklyDiv', DEFAULT_INJECT_OPTIONS);
  });

  teardown(function (this: Mocha.Context) {
    sharedTestTeardown.call(this, workspace);
  });

  test('bringToFront keeps DOM focus on the block when it moves it later', function () {
    const block1 = workspace.newBlock('text_print');
    const block2 = workspace.newBlock('text_print');
    block1.initSvg();
    block1.render();
    block2.initSvg();
    block2.render();
    const focusManager = Blockly.getFocusManager();
    focusManager.focusNode(block1);
    clock.runAll();

    // block2 was added after block1, so block1 is not last in the canvas.
    block1.bringToFront();
    clock.runAll();

    assert.equal(focusManager.getFocusedNode(), block1);
    assert.equal(document.activeElement, block1.getFocusableElement());
  });

  test('connection highlight keeps DOM focus on a moved sibling', function () {
    const block = workspace.newBlock('controls_repeat_ext');
    block.initSvg();
    block.render();
    const connections = block.getConnections_(false).filter((connection) => {
      const highlight = block
        .getSvgRoot()
        .querySelector(`#${CSS.escape(connection.id)}`);
      return highlight !== null;
    });
    assert.isAtLeast(connections.length, 2);
    // Order the connections the same way their highlight paths appear in the
    // block's SVG group.
    connections.sort((a, b) => {
      const aElement = block
        .getSvgRoot()
        .querySelector(`#${CSS.escape(a.id)}`)!;
      const bElement = block
        .getSvgRoot()
        .querySelector(`#${CSS.escape(b.id)}`)!;
      return aElement.compareDocumentPosition(bElement) &
        Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1;
    });
    const earlier = connections[0];
    const later = connections[connections.length - 1];
    const focusManager = Blockly.getFocusManager();
    focusManager.focusNode(later);
    clock.runAll();

    // Highlighting an earlier connection moves the later connection's focused
    // highlight path in the DOM.
    earlier.highlight();
    clock.runAll();

    assert.equal(focusManager.getFocusedNode(), later);
    assert.equal(document.activeElement, later.getFocusableElement());
  });
});
