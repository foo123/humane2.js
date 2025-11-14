/**
 * humane2.js
 * Humanized Messages for Notifications
 *
 * @VERSION 1.0.0
 * https://github.com/foo123/humane2.js
 *
 * adapted from https://github.com/wavded/humane-js
 * @license MIT
 */
(function(name, context, definition) {
    if (typeof module !== 'undefined') module.exports = definition(name, context);
    else if (typeof define === 'function' && typeof define.amd  === 'object') define(definition);
    else context[name] = definition(name, context);
})('humane2', 'undefined' !== typeof self ? self : this, function(name, context) {
"use strict";

var win = window,
    doc = document,
    HAS = Object.prototype.hasOwnProperty,
    isArray = Array.isArray || function (obj) {return Object.prototype.toString.call(obj) === '[object Array]';},
    isFunction = function(x) {return 'function' === typeof x;}
;

function Humane2(o)
{
    var self = this;
    o || (o = {});
    self.queue = [];
    self.baseCls = o.baseCls || 'humane';
    self.addnCls = o.addnCls || '';
    self.timeout = 'timeout' in o ? o.timeout : 2500;
    self.waitForMove = o.waitForMove || false;
    self.clickToClose = o.clickToClose || false;
    self.timeoutAfterMove = o.timeoutAfterMove || false;
    self.container = o.container;

    try {
        _setupEl.call(self); // attempt to setup elements
    } catch (e) {
        on(win, 'load', bind(_setupEl, self)); // dom wasn't ready, wait till ready
    }
}
Humane2.VERSION = '1.0.0';
Humane2.prototype = {
    constructor: Humane2,
    queue: null,
    baseCls: 'humane',
    addnCls: '',
    timeout: 2500,
    currentTimer: null,
    waitForMove: false,
    clickToClose: false,
    timeoutAfterMove: false,
    container: null,
    removeEventsSet: false,
    _animating: false,
    removeEvent: null,
    transEvent: null,
    currentMsg: null,
    remove: function(e) {
        var self = this, cb = isFunction(e) ? e : null;

        off(doc.body, 'mousemove', self.removeEvent);
        off(doc.body, 'click', self.removeEvent);
        off(doc.body, 'keypress', self.removeEvent);
        off(doc.body, 'touchstart', self.removeEvent);
        off(self.el, 'click', self.removeEvent);
        off(self.el, 'touchstart', self.removeEvent);
        self.removeEventsSet = false;

        if (cb && self.currentMsg) self.currentMsg.cb = cb;
        if (self._animating) _hideMsg.call(self);
        else if (cb) cb();
    },
    log: function(html, o, cb, defaults) {
        var self = this, msg = {}, opt;
        if (defaults)
        {
            for (opt in defaults)
            {
                if (HAS.call(defaults, opt)) msg[opt] = defaults[opt];
            }
        }

        if (isFunction(o))
        {
            cb = o
        }
        else if (o)
        {
            for (opt in o)
            {
                if (HAS.call(o, opt)) msg[opt] = o[opt];
            }
        }

        msg.html = html;
        if (isFunction(cb)) msg.cb = cb;
        self.queue.push(msg);
        _run(self);
        return self;
    },
    spawn: function(defaults, newInstance) {
        var self = this;
        return function(html, o, cb) {
            (true === newInstance ? self.clone() : self).log(html, o, cb, defaults);
            return self;
        };
    },
    create: function(o) {
        return new Humane2(o);
    },
    clone: function() {
        var self = this;
        return new Humane2({
            baseCls: self.baseCls,
            addnCls: self.addnCls,
            timeout: self.timeout,
            waitForMove: self.waitForMove,
            clickToClose: self.clickToClose,
            timeoutAfterMove: self.timeoutAfterMove,
            container: self.container
        });
    }
};

// private methods
function _setupEl()
{
    var self = this, el = doc.createElement('div');
    el.style.display = 'none';
    if (!self.container)
    {
        if (doc.body) self.container = doc.body;
        else throw 'no document.body';
    }
    self.container.appendChild(el);
    self.el = el;
    self.removeEvent = bind(function() {
        var timeoutAfterMove = config(this.currentMsg.timeoutAfterMove, this.timeoutAfterMove);
        if (!timeoutAfterMove)
        {
            this.remove();
        }
        else
        {
            setTimeout(bind(this.remove, this), timeoutAfterMove);
        }
    }, self);

    self.transEvent = bind(_afterAnimation, self);
    _run(self);
}
function _run(self)
{
    if (self._animating || !self.queue.length || !self.el) return;

    self._animating = true;
    if (self.currentTimer)
    {
        clearTimeout(self.currentTimer);
        self.currentTimer = null;
    }

    var msg = self.queue.shift();
    var clickToClose = config(msg.clickToClose, self.clickToClose);

    if (clickToClose)
    {
        on(self.el, 'click', self.removeEvent);
        on(self.el, 'touchstart', self.removeEvent);
    }

    var timeout = config(msg.timeout, self.timeout);

    if (timeout > 0)
    {
        self.currentTimer = setTimeout(bind(_afterTimeout, self), timeout);
    }

    if (isArray(msg.html))
    {
        msg.html = '<ul><li>'+msg.html.join('<li>')+'</ul>';
    }

    self.el.innerHTML = msg.html;
    self.currentMsg = msg;
    self.el.className = self.baseCls;
    self.el.style.display = 'block';
    setTimeout(bind(_showMsg, self), 50);
}
function _showMsg()
{
    var self = this, addnCls = config(self.currentMsg.addnCls, self.addnCls);
    self.el.className = self.baseCls+' '+addnCls+' '+self.baseCls+'-animate';
}
function _hideMsg()
{
    var self = this, addnCls = config(self.currentMsg.addnCls, self.addnCls);
    self.el.className = self.baseCls+' '+addnCls;
    on(self.el, 'transitionend', self.transEvent);
}
function _afterAnimation()
{
    var self = this;
    off(self.el, 'transitionend', self.transEvent);

    if (isFunction(self.currentMsg.cb)) self.currentMsg.cb();
    self.el.style.display = 'none';

    self._animating = false;
    _run(self);
}
function _afterTimeout()
{
    var self = this;
    if (!config(self.currentMsg.waitForMove, self.waitForMove))
    {
        self.remove();
    }
    else if (!self.removeEventsSet)
    {
        on(doc.body, 'mousemove', self.removeEvent);
        on(doc.body, 'click', self.removeEvent);
        on(doc.body, 'keypress', self.removeEvent);
        on(doc.body, 'touchstart', self.removeEvent);
        self.removeEventsSet = true;
    }
}

// utils
function on(el, type, cb)
{
    'addEventListener' in win ? el.addEventListener(type, cb, false) : el.attachEvent('on'+type, cb);
}
function off(el, type, cb)
{
    'removeEventListener' in win ? el.removeEventListener(type, cb, false) : el.detachEvent('on'+type, cb);
}
function bind(fn, ctx)
{
    return function () {fn.apply(ctx, arguments);}
}
function config(preferred, fallback)
{
    return preferred != null ? preferred : fallback;
}

// export it
return new Humane2();
});
