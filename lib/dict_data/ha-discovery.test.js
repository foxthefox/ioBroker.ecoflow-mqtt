'use strict';

/* global describe, it */

const { expect } = require('chai');
const plug = require('./ef_plug_data.js');
const pstream = require('./ef_pstream_data.js');

/** Collect every `{ device_class, unit_of_measurement }` entry of a deviceStates tree. */
function collect(node, path, out) {
    if (node && typeof node === 'object') {
        if (typeof node.unit_of_measurement === 'string' && 'device_class' in node) {
            out.push({ path: path.join('.'), entry: node });
        }
        for (const key of Object.keys(node)) {
            collect(node[key], [...path, key], out);
        }
    }
    return out;
}

describe('Home Assistant discovery data', () => {
    it('does not publish a watt value with the voltage device class', () => {
        const wrong = [];
        for (const [name, mod] of Object.entries({ plug, pstream })) {
            for (const { path, entry } of collect(mod.deviceStates, [name], [])) {
                if (entry.unit_of_measurement === 'W' && entry.device_class === 'voltage') {
                    wrong.push(path);
                }
            }
        }
        expect(wrong).to.eql([]);
    });

    it('scales the PowerStream rated power like the permanent power', () => {
        const level = pstream.deviceStates.inverter_heartbeat.level;
        expect(level.ratedPower.mult).to.equal(level.permanentWatts.mult);
    });

    it('lets the Smart Plug max power reach the 3300 W of the UK plug', () => {
        expect(plug.deviceStates.plug_heartbeat.level.maxWatts.max).to.be.at.least(3300);
    });
});
