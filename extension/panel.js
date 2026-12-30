(()=>{var nh=Object.create;var Sr=Object.defineProperty;var uh=Object.getOwnPropertyDescriptor;var ih=Object.getOwnPropertyNames;var ch=Object.getPrototypeOf,fh=Object.prototype.hasOwnProperty;var Ml=(t,l)=>()=>{try{return l||t((l={exports:{}}).exports,l),l.exports}catch(e){throw l=0,e}};var oh=(t,l,e,a)=>{if(l&&typeof l=="object"||typeof l=="function")for(let n of ih(l))!fh.call(t,n)&&n!==e&&Sr(t,n,{get:()=>l[n],enumerable:!(a=uh(l,n))||a.enumerable});return t};var Nt=(t,l,e)=>(e=t!=null?nh(ch(t)):{},oh(l||!t||!t.__esModule?Sr(e,"default",{value:t,enumerable:!0}):e,t));var Rr=Ml(x=>{"use strict";var cc=Symbol.for("react.transitional.element"),rh=Symbol.for("react.portal"),sh=Symbol.for("react.fragment"),dh=Symbol.for("react.strict_mode"),mh=Symbol.for("react.profiler"),hh=Symbol.for("react.consumer"),vh=Symbol.for("react.context"),gh=Symbol.for("react.forward_ref"),yh=Symbol.for("react.suspense"),bh=Symbol.for("react.memo"),Nr=Symbol.for("react.lazy"),ph=Symbol.for("react.activity"),Sh=Symbol.for("react.view_transition"),Er=Symbol.iterator;function Eh(t){return t===null||typeof t!="object"?null:(t=Er&&t[Er]||t["@@iterator"],typeof t=="function"?t:null)}var _r={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Ar=Object.assign,Or={};function ma(t,l,e){this.props=t,this.context=l,this.refs=Or,this.updater=e||_r}ma.prototype.isReactComponent={};ma.prototype.setState=function(t,l){if(typeof t!="object"&&typeof t!="function"&&t!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,t,l,"setState")};ma.prototype.forceUpdate=function(t){this.updater.enqueueForceUpdate(this,t,"forceUpdate")};function Mr(){}Mr.prototype=ma.prototype;function fc(t,l,e){this.props=t,this.context=l,this.refs=Or,this.updater=e||_r}var oc=fc.prototype=new Mr;oc.constructor=fc;Ar(oc,ma.prototype);oc.isPureReactComponent=!0;var Tr=Array.isArray;function ic(){}var lt={H:null,A:null,T:null,S:null},Cr=Object.prototype.hasOwnProperty;function rc(t,l,e){var a=e.ref;return{$$typeof:cc,type:t,key:l,ref:a!==void 0?a:null,props:e}}function Th(t,l){return rc(t.type,l,t.props)}function sc(t){return typeof t=="object"&&t!==null&&t.$$typeof===cc}function zh(t){var l={"=":"=0",":":"=2"};return"$"+t.replace(/[=:]/g,function(e){return l[e]})}var zr=/\/+/g;function uc(t,l){return typeof t=="object"&&t!==null&&t.key!=null?zh(""+t.key):l.toString(36)}function wh(t){switch(t.status){case"fulfilled":return t.value;case"rejected":throw t.reason;default:switch(typeof t.status=="string"?t.then(ic,ic):(t.status="pending",t.then(function(l){t.status==="pending"&&(t.status="fulfilled",t.value=l)},function(l){t.status==="pending"&&(t.status="rejected",t.reason=l)})),t.status){case"fulfilled":return t.value;case"rejected":throw t.reason}}throw t}function da(t,l,e,a,n){var u=typeof t;(u==="undefined"||u==="boolean")&&(t=null);var i=!1;if(t===null)i=!0;else switch(u){case"bigint":case"string":case"number":i=!0;break;case"object":switch(t.$$typeof){case cc:case rh:i=!0;break;case Nr:return i=t._init,da(i(t._payload),l,e,a,n)}}if(i)return n=n(t),i=a===""?"."+uc(t,0):a,Tr(n)?(e="",i!=null&&(e=i.replace(zr,"$&/")+"/"),da(n,l,e,"",function(s){return s})):n!=null&&(sc(n)&&(n=Th(n,e+(n.key==null||t&&t.key===n.key?"":(""+n.key).replace(zr,"$&/")+"/")+i)),l.push(n)),1;i=0;var c=a===""?".":a+":";if(Tr(t))for(var f=0;f<t.length;f++)a=t[f],u=c+uc(a,f),i+=da(a,l,e,u,n);else if(f=Eh(t),typeof f=="function")for(t=f.call(t),f=0;!(a=t.next()).done;)a=a.value,u=c+uc(a,f++),i+=da(a,l,e,u,n);else if(u==="object"){if(typeof t.then=="function")return da(wh(t),l,e,a,n);throw l=String(t),Error("Objects are not valid as a React child (found: "+(l==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":l)+"). If you meant to render a collection of children, use an array instead.")}return i}function gu(t,l,e){if(t==null)return t;var a=[],n=0;return da(t,a,"","",function(u){return l.call(e,u,n++)}),a}function Nh(t){if(t._status===-1){var l=t._result,e=l();e.then(function(a){(t._status===0||t._status===-1)&&(t._status=1,t._result=a,e.status===void 0&&(e.status="fulfilled",e.value=a))},function(a){(t._status===0||t._status===-1)&&(t._status=2,t._result=a,e.status===void 0&&(e.status="rejected",e.reason=a))}),t._status===-1&&(t._status=0,t._result=e)}if(t._status===1)return t._result.default;throw t._result}var wr=typeof reportError=="function"?reportError:function(t){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var l=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof t=="object"&&t!==null&&typeof t.message=="string"?String(t.message):String(t),error:t});if(!window.dispatchEvent(l))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",t);return}console.error(t)};function Dr(t){var l=lt.T,e={};e.types=l!==null?l.types:null,lt.T=e;try{var a=t(),n=lt.S;n!==null&&n(e,a),typeof a=="object"&&a!==null&&typeof a.then=="function"&&a.then(ic,wr)}catch(u){wr(u)}finally{l!==null&&e.types!==null&&(l.types=e.types),lt.T=l}}function Ur(t){var l=lt.T;if(l!==null){var e=l.types;e===null?l.types=[t]:e.indexOf(t)===-1&&e.push(t)}else Dr(Ur.bind(null,t))}var _h={map:gu,forEach:function(t,l,e){gu(t,function(){l.apply(this,arguments)},e)},count:function(t){var l=0;return gu(t,function(){l++}),l},toArray:function(t){return gu(t,function(l){return l})||[]},only:function(t){if(!sc(t))throw Error("React.Children.only expected to receive a single React element child.");return t}};x.Activity=ph;x.Children=_h;x.Component=ma;x.Fragment=sh;x.Profiler=mh;x.PureComponent=fc;x.StrictMode=dh;x.Suspense=yh;x.ViewTransition=Sh;x.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=lt;x.__COMPILER_RUNTIME={__proto__:null,c:function(t){return lt.H.useMemoCache(t)}};x.addTransitionType=Ur;x.cache=function(t){return function(){return t.apply(null,arguments)}};x.cacheSignal=function(){return null};x.cloneElement=function(t,l,e){if(t==null)throw Error("The argument must be a React element, but you passed "+t+".");var a=Ar({},t.props),n=t.key;if(l!=null)for(u in l.key!==void 0&&(n=""+l.key),l)!Cr.call(l,u)||u==="key"||u==="__self"||u==="__source"||u==="ref"&&l.ref===void 0||(a[u]=l[u]);var u=arguments.length-2;if(u===1)a.children=e;else if(1<u){for(var i=Array(u),c=0;c<u;c++)i[c]=arguments[c+2];a.children=i}return rc(t.type,n,a)};x.createContext=function(t){return t={$$typeof:vh,_currentValue:t,_currentValue2:t,_threadCount:0,Provider:null,Consumer:null},t.Provider=t,t.Consumer={$$typeof:hh,_context:t},t};x.createElement=function(t,l,e){var a,n={},u=null;if(l!=null)for(a in l.key!==void 0&&(u=""+l.key),l)Cr.call(l,a)&&a!=="key"&&a!=="__self"&&a!=="__source"&&(n[a]=l[a]);var i=arguments.length-2;if(i===1)n.children=e;else if(1<i){for(var c=Array(i),f=0;f<i;f++)c[f]=arguments[f+2];n.children=c}if(t&&t.defaultProps)for(a in i=t.defaultProps,i)n[a]===void 0&&(n[a]=i[a]);return rc(t,u,n)};x.createRef=function(){return{current:null}};x.forwardRef=function(t){return{$$typeof:gh,render:t}};x.isValidElement=sc;x.lazy=function(t){return{$$typeof:Nr,_payload:{_status:-1,_result:t},_init:Nh}};x.memo=function(t,l){return{$$typeof:bh,type:t,compare:l===void 0?null:l}};x.startTransition=Dr;x.unstable_useCacheRefresh=function(){return lt.H.useCacheRefresh()};x.use=function(t){return lt.H.use(t)};x.useActionState=function(t,l,e){return lt.H.useActionState(t,l,e)};x.useCallback=function(t,l){return lt.H.useCallback(t,l)};x.useContext=function(t){return lt.H.useContext(t)};x.useDebugValue=function(){};x.useDeferredValue=function(t,l){return lt.H.useDeferredValue(t,l)};x.useEffect=function(t,l){return lt.H.useEffect(t,l)};x.useEffectEvent=function(t){return lt.H.useEffectEvent(t)};x.useId=function(){return lt.H.useId()};x.useImperativeHandle=function(t,l,e){return lt.H.useImperativeHandle(t,l,e)};x.useInsertionEffect=function(t,l){return lt.H.useInsertionEffect(t,l)};x.useLayoutEffect=function(t,l){return lt.H.useLayoutEffect(t,l)};x.useMemo=function(t,l){return lt.H.useMemo(t,l)};x.useOptimistic=function(t,l){return lt.H.useOptimistic(t,l)};x.useReducer=function(t,l,e){return lt.H.useReducer(t,l,e)};x.useRef=function(t){return lt.H.useRef(t)};x.useState=function(t){return lt.H.useState(t)};x.useSyncExternalStore=function(t,l,e){return lt.H.useSyncExternalStore(t,l,e)};x.useTransition=function(){return lt.H.useTransition()};x.version="19.3.1"});var fe=Ml((Zy,xr)=>{"use strict";xr.exports=Rr()});var Vr=Ml(ut=>{"use strict";function vc(t,l){var e=t.length;t.push(l);t:for(;0<e;){var a=e-1>>>1,n=t[a];if(0<yu(n,l))t[a]=l,t[e]=n,e=a;else break t}}function Cl(t){return t.length===0?null:t[0]}function pu(t){if(t.length===0)return null;var l=t[0],e=t.pop();if(e!==l){t[0]=e;t:for(var a=0,n=t.length,u=n>>>1;a<u;){var i=2*(a+1)-1,c=t[i],f=i+1,s=t[f];if(0>yu(c,e))f<n&&0>yu(s,c)?(t[a]=s,t[f]=e,a=f):(t[a]=c,t[i]=e,a=i);else if(f<n&&0>yu(s,e))t[a]=s,t[f]=e,a=f;else break t}}return l}function yu(t,l){var e=t.sortIndex-l.sortIndex;return e!==0?e:t.id-l.id}ut.unstable_now=void 0;typeof performance=="object"&&typeof performance.now=="function"?(Hr=performance,ut.unstable_now=function(){return Hr.now()}):(dc=Date,Br=dc.now(),ut.unstable_now=function(){return dc.now()-Br});var Hr,dc,Br,Kl=[],oe=[],Ah=1,ol=null,xt=3,gc=!1,hn=!1,vn=!1,yc=!1,jr=typeof setTimeout=="function"?setTimeout:null,Gr=typeof clearTimeout=="function"?clearTimeout:null,qr=typeof setImmediate<"u"?setImmediate:null;function bu(t){for(var l=Cl(oe);l!==null;){if(l.callback===null)pu(oe);else if(l.startTime<=t)pu(oe),l.sortIndex=l.expirationTime,vc(Kl,l);else break;l=Cl(oe)}}function bc(t){if(vn=!1,bu(t),!hn)if(Cl(Kl)!==null)hn=!0,va||(va=!0,ha());else{var l=Cl(oe);l!==null&&pc(bc,l.startTime-t)}}var va=!1,gn=-1,Lr=5,Xr=-1;function Qr(){return yc?!0:!(ut.unstable_now()-Xr<Lr)}function mc(){if(yc=!1,va){var t=ut.unstable_now();Xr=t;var l=!0;try{t:{hn=!1,vn&&(vn=!1,Gr(gn),gn=-1),gc=!0;var e=xt;try{l:{for(bu(t),ol=Cl(Kl);ol!==null&&!(ol.expirationTime>t&&Qr());){var a=ol.callback;if(typeof a=="function"){ol.callback=null,xt=ol.priorityLevel;var n=a(ol.expirationTime<=t);if(t=ut.unstable_now(),typeof n=="function"){ol.callback=n,bu(t),l=!0;break l}ol===Cl(Kl)&&pu(Kl),bu(t)}else pu(Kl);ol=Cl(Kl)}if(ol!==null)l=!0;else{var u=Cl(oe);u!==null&&pc(bc,u.startTime-t),l=!1}}break t}finally{ol=null,xt=e,gc=!1}l=void 0}}finally{l?ha():va=!1}}}var ha;typeof qr=="function"?ha=function(){qr(mc)}:typeof MessageChannel<"u"?(hc=new MessageChannel,Yr=hc.port2,hc.port1.onmessage=mc,ha=function(){Yr.postMessage(null)}):ha=function(){jr(mc,0)};var hc,Yr;function pc(t,l){gn=jr(function(){t(ut.unstable_now())},l)}ut.unstable_IdlePriority=5;ut.unstable_ImmediatePriority=1;ut.unstable_LowPriority=4;ut.unstable_NormalPriority=3;ut.unstable_Profiling=null;ut.unstable_UserBlockingPriority=2;ut.unstable_cancelCallback=function(t){t.callback=null};ut.unstable_forceFrameRate=function(t){0>t||125<t?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):Lr=0<t?Math.floor(1e3/t):5};ut.unstable_getCurrentPriorityLevel=function(){return xt};ut.unstable_next=function(t){switch(xt){case 1:case 2:case 3:var l=3;break;default:l=xt}var e=xt;xt=l;try{return t()}finally{xt=e}};ut.unstable_requestPaint=function(){yc=!0};ut.unstable_runWithPriority=function(t,l){switch(t){case 1:case 2:case 3:case 4:case 5:break;default:t=3}var e=xt;xt=t;try{return l()}finally{xt=e}};ut.unstable_scheduleCallback=function(t,l,e){var a=ut.unstable_now();switch(typeof e=="object"&&e!==null?(e=e.delay,e=typeof e=="number"&&0<e?a+e:a):e=a,t){case 1:var n=-1;break;case 2:n=250;break;case 5:n=1073741823;break;case 4:n=1e4;break;default:n=5e3}return n=e+n,t={id:Ah++,callback:l,priorityLevel:t,startTime:e,expirationTime:n,sortIndex:-1},e>a?(t.sortIndex=e,vc(oe,t),Cl(Kl)===null&&t===Cl(oe)&&(vn?(Gr(gn),gn=-1):vn=!0,pc(bc,e-a))):(t.sortIndex=n,vc(Kl,t),hn||gc||(hn=!0,va||(va=!0,ha()))),t};ut.unstable_shouldYield=Qr;ut.unstable_wrapCallback=function(t){var l=xt;return function(){var e=xt;xt=l;try{return t.apply(this,arguments)}finally{xt=e}}}});var Kr=Ml((Jy,Zr)=>{"use strict";Zr.exports=Vr()});var Wr=Ml(Ht=>{"use strict";var Oh=fe();function kr(t){var l="https://react.dev/errors/"+t;if(1<arguments.length){l+="?args[]="+encodeURIComponent(arguments[1]);for(var e=2;e<arguments.length;e++)l+="&args[]="+encodeURIComponent(arguments[e])}return"Minified React error #"+t+"; visit "+l+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function re(){}var jt={d:{f:re,r:function(){throw Error(kr(522))},D:re,C:re,L:re,m:re,X:re,S:re,M:re},p:0,findDOMNode:null},Mh=Symbol.for("react.portal"),Ch=Symbol.for("react.recoverable"),Jr=Symbol.for("react.optimistic_key");function Dh(t,l,e){var a=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:Mh,key:a==null?null:a===Jr?Jr:""+a,children:t,containerInfo:l,implementation:e}}var yn=Oh.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;function Su(t,l){if(t==="font")return"";if(typeof l=="string")return l==="use-credentials"?l:""}Ht.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=jt;Ht.browser=function(t){return{$$typeof:Ch,_reason:t}};Ht.createPortal=function(t,l){var e=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!l||l.nodeType!==1&&l.nodeType!==9&&l.nodeType!==11)throw Error(kr(299));return Dh(t,l,null,e)};Ht.flushSync=function(t){var l=yn.T,e=jt.p;try{if(yn.T=null,jt.p=2,t)return t()}finally{yn.T=l,jt.p=e,jt.d.f()}};Ht.preconnect=function(t,l){typeof t=="string"&&(l?(l=l.crossOrigin,l=typeof l=="string"?l==="use-credentials"?l:"":void 0):l=null,jt.d.C(t,l))};Ht.prefetchDNS=function(t){typeof t=="string"&&jt.d.D(t)};Ht.preinit=function(t,l){if(typeof t=="string"&&l&&typeof l.as=="string"){var e=l.as,a=Su(e,l.crossOrigin),n=typeof l.integrity=="string"?l.integrity:void 0,u=typeof l.fetchPriority=="string"?l.fetchPriority:void 0;e==="style"?jt.d.S(t,typeof l.precedence=="string"?l.precedence:void 0,{crossOrigin:a,integrity:n,fetchPriority:u}):e==="script"&&jt.d.X(t,{crossOrigin:a,integrity:n,fetchPriority:u,nonce:typeof l.nonce=="string"?l.nonce:void 0})}};Ht.preinitModule=function(t,l){if(typeof t=="string")if(typeof l=="object"&&l!==null){if(l.as==null||l.as==="script"){var e=Su(l.as,l.crossOrigin);jt.d.M(t,{crossOrigin:e,integrity:typeof l.integrity=="string"?l.integrity:void 0,nonce:typeof l.nonce=="string"?l.nonce:void 0,fetchPriority:typeof l.fetchPriority=="string"?l.fetchPriority:void 0})}}else l==null&&jt.d.M(t)};Ht.preload=function(t,l){if(typeof t=="string"&&typeof l=="object"&&l!==null&&typeof l.as=="string"){var e=l.as,a=Su(e,l.crossOrigin);jt.d.L(t,e,{crossOrigin:a,integrity:typeof l.integrity=="string"?l.integrity:void 0,nonce:typeof l.nonce=="string"?l.nonce:void 0,type:typeof l.type=="string"?l.type:void 0,fetchPriority:typeof l.fetchPriority=="string"?l.fetchPriority:void 0,referrerPolicy:typeof l.referrerPolicy=="string"?l.referrerPolicy:void 0,imageSrcSet:typeof l.imageSrcSet=="string"?l.imageSrcSet:void 0,imageSizes:typeof l.imageSizes=="string"?l.imageSizes:void 0,media:typeof l.media=="string"?l.media:void 0})}};Ht.preloadModule=function(t,l){if(typeof t=="string")if(l){var e=Su(l.as,l.crossOrigin);jt.d.m(t,{as:typeof l.as=="string"&&l.as!=="script"?l.as:void 0,crossOrigin:e,integrity:typeof l.integrity=="string"?l.integrity:void 0,nonce:typeof l.nonce=="string"?l.nonce:void 0,fetchPriority:typeof l.fetchPriority=="string"?l.fetchPriority:void 0})}else jt.d.m(t)};Ht.requestFormReset=function(t){jt.d.r(t)};Ht.unstable_batchedUpdates=function(t,l){return t(l)};Ht.useFormState=function(t,l,e){return yn.H.useFormState(t,l,e)};Ht.useFormStatus=function(){return yn.H.useHostTransitionStatus()};Ht.version="19.3.1"});var Sc=Ml((Wy,$r)=>{"use strict";function Fr(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Fr)}catch(t){console.error(t)}}Fr(),$r.exports=Wr()});var q1=Ml(lc=>{"use strict";var pt=Kr(),B0=fe(),Uh=Sc();function p(t){var l="https://react.dev/errors/"+t;if(1<arguments.length){l+="?args[]="+encodeURIComponent(arguments[1]);for(var e=2;e<arguments.length;e++)l+="&args[]="+encodeURIComponent(arguments[e])}return"Minified React error #"+t+"; visit "+l+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function q0(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function nu(t){for(var l=t,e=l;e&&!e.alternate;)l=e,(l.flags&4098)!==0&&(t=l.return),e=l.return;for(;l.return;)l=l.return;return l.tag===3?t:null}function Y0(t){if(t.tag===13){var l=t.memoizedState;if(l===null&&(t=t.alternate,t!==null&&(l=t.memoizedState)),l!==null)return l.dehydrated}return null}function j0(t){if(t.tag===31){var l=t.memoizedState;if(l===null&&(t=t.alternate,t!==null&&(l=t.memoizedState)),l!==null)return l.dehydrated}return null}function Ir(t){if(nu(t)!==t)throw Error(p(188))}function Rh(t){var l=t.alternate;if(!l){if(l=nu(t),l===null)throw Error(p(188));return l!==t?null:t}for(var e=t,a=l;;){var n=e.return;if(n===null)break;var u=n.alternate;if(u===null){if(a=n.return,a!==null){e=a;continue}break}if(n.child===u.child){for(u=n.child;u;){if(u===e)return Ir(n),t;if(u===a)return Ir(n),l;u=u.sibling}throw Error(p(188))}if(e.return!==a.return)e=n,a=u;else{for(var i=!1,c=n.child;c;){if(c===e){i=!0,e=n,a=u;break}if(c===a){i=!0,a=n,e=u;break}c=c.sibling}if(!i){for(c=u.child;c;){if(c===e){i=!0,e=u,a=n;break}if(c===a){i=!0,a=u,e=n;break}c=c.sibling}if(!i)throw Error(p(189))}}if(e.alternate!==a)throw Error(p(190))}if(e.tag!==3)throw Error(p(188));return e.stateNode.current===e?t:l}function G0(t){var l=t.tag;if(l===5||l===26||l===27||l===6)return t;for(t=t.child;t!==null;){if(l=G0(t),l!==null)return l;t=t.sibling}return null}function Wt(t,l,e,a,n,u){for(;t!==null;){if((t.tag===5||t.tag===27||t.tag===6)&&e(t,a,n,u)||(t.tag!==22||t.memoizedState===null)&&(l||t.tag!==5&&t.tag!==27)&&Wt(t.child,l,e,a,n,u))return!0;t=t.sibling}return!1}function ia(t){for(t=t.return;t!==null;){if(t.tag===3||t.tag===5||t.tag===27)return t;t=t.return}return null}function Pr(t){var l=!1;for(t=t.return;t!==null&&(t.tag===4&&(l=!0),!(t.tag===3||t.tag===5||t.tag===27));)t=t.return;return l}function L0(t){var l=[null,null],e=ia(t);return e===null||X0(l,t,e.child,{foundSelf:!1}),l}function X0(t,l,e,a){for(;e!==null;){if(e===l)a.foundSelf=!0;else if(e.tag===5||e.tag===27||e.tag===6){if(a.foundSelf)return t[1]=e,!0;t[0]=e}else if((e.tag!==22||e.memoizedState===null)&&X0(t,l,e.child,a))return!0;e=e.sibling}return!1}function bt(t){switch(t.tag){case 5:case 27:case 6:return t.stateNode;case 3:return t.stateNode.containerInfo;default:throw Error(p(559))}}var Ta=null,Ic=null;function xh(t,l,e){return t===e?!0:t===l?(Ta=t,!0):!1}function Hh(t,l,e){return t===e?(Ic=t,!1):t===l?(Ic!==null&&(Ta=t),!0):!1}function ts(t){if(t===null)return null;do t=t===null?null:t.return;while(t&&t.tag!==5&&t.tag!==27&&t.tag!==3);return t||null}function Pc(t,l,e){for(var a=0,n=t;n;n=e(n))a++;n=0;for(var u=l;u;u=e(u))n++;for(;0<a-n;)t=e(t),a--;for(;0<n-a;)l=e(l),n--;for(;a--;){if(t===l||l!==null&&t===l.alternate)return t;t=e(t),l=e(l)}return null}var tt=Object.assign,Bh=Symbol.for("react.element"),Eu=Symbol.for("react.transitional.element"),wn=Symbol.for("react.portal"),za=Symbol.for("react.fragment"),Q0=Symbol.for("react.strict_mode"),tf=Symbol.for("react.profiler"),V0=Symbol.for("react.consumer"),Bl=Symbol.for("react.context"),ro=Symbol.for("react.forward_ref"),lf=Symbol.for("react.suspense"),ef=Symbol.for("react.suspense_list"),so=Symbol.for("react.memo"),he=Symbol.for("react.lazy"),af=Symbol.for("react.activity"),qh=Symbol.for("react.legacy_hidden"),Yh=Symbol.for("react.memo_cache_sentinel"),nf=Symbol.for("react.view_transition"),jh=Symbol.for("react.recoverable"),ls=Symbol.iterator;function bn(t){return t===null||typeof t!="object"?null:(t=ls&&t[ls]||t["@@iterator"],typeof t=="function"?t:null)}var Gh=Symbol.for("react.client.reference");function uf(t){if(t==null)return null;if(typeof t=="function")return t.$$typeof===Gh?null:t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case za:return"Fragment";case tf:return"Profiler";case Q0:return"StrictMode";case lf:return"Suspense";case ef:return"SuspenseList";case af:return"Activity";case nf:return"ViewTransition"}if(typeof t=="object")switch(t.$$typeof){case wn:return"Portal";case Bl:return t.displayName||"Context";case V0:return(t._context.displayName||"Context")+".Consumer";case ro:var l=t.render;return t=t.displayName,t||(t=l.displayName||l.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case so:return l=t.displayName||null,l!==null?l:uf(t.type)||"Memo";case he:l=t._payload,t=t._init;try{return uf(t(l))}catch{}}return null}var Nn=Array.isArray,D=B0.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,K=Uh.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,Je={pending:!1,data:null,method:null,action:null},cf=[],wa=-1;function Ql(t){return{current:t}}function Mt(t){0>wa||(t.current=cf[wa],cf[wa]=null,wa--)}function nt(t,l){wa++,cf[wa]=t.current,t.current=l}var Gl=Ql(null),Xn=Ql(null),ze=Ql(null),ci=Ql(null);function fi(t,l){switch(nt(ze,l),nt(Xn,t),nt(Gl,null),l.nodeType){case 9:case 11:t=(t=l.documentElement)&&(t=t.namespaceURI)?v0(t):0;break;default:if(t=l.tagName,l=l.namespaceURI)l=v0(l),t=d1(l,t);else switch(t){case"svg":t=1;break;case"math":t=2;break;default:t=0}}Mt(Gl),nt(Gl,t)}function Va(){Mt(Gl),Mt(Xn),Mt(ze)}function ff(t){var l=t.memoizedState;l!==null&&(tn._currentValue=l.memoizedState,nt(ci,t)),l=Gl.current;var e=d1(l,t.type);l!==e&&(nt(Xn,t),nt(Gl,e))}function oi(t){Xn.current===t&&(Mt(Gl),Mt(Xn)),ci.current===t&&(Mt(ci),tn._currentValue=Je)}var Ec,es;function de(t){if(Ec===void 0)try{throw Error()}catch(e){var l=e.stack.trim().match(/\n( *(at )?)/);Ec=l&&l[1]||"",es=-1<e.stack.indexOf(`
    at`)?" (<anonymous>)":-1<e.stack.indexOf("@")?"@unknown:0:0":""}return`
`+Ec+t+es}var Tc=!1;function zc(t,l){if(!t||Tc)return"";Tc=!0;var e=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{var a={DetermineComponentFrameRoot:function(){try{if(l){var g=function(){throw Error()};if(Object.defineProperty(g.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(g,[])}catch(E){var r=E}Reflect.construct(t,[],g)}else{try{g.call()}catch(E){r=E}g=!1;try{var m=Object.getOwnPropertyDescriptor(t.prototype,"props");Object.defineProperty(t.prototype,"props",{configurable:!0,set:function(){throw Error()}}),g=!0,new t}finally{g&&(m!==void 0?Object.defineProperty(t.prototype,"props",m):delete t.prototype.props)}}}else{try{throw Error()}catch(E){r=E}(g=t())&&typeof g.catch=="function"&&g.catch(function(){})}}catch(E){if(E&&r&&typeof E.stack=="string")return[E.stack,r.stack]}return[null,null]}};a.DetermineComponentFrameRoot.displayName="DetermineComponentFrameRoot";var n=Object.getOwnPropertyDescriptor(a.DetermineComponentFrameRoot,"name");n&&n.configurable&&Object.defineProperty(a.DetermineComponentFrameRoot,"name",{value:"DetermineComponentFrameRoot"});var u=a.DetermineComponentFrameRoot(),i=u[0],c=u[1];if(i&&c){var f=i.split(`
`),s=c.split(`
`);for(n=a=0;a<f.length&&!f[a].includes("DetermineComponentFrameRoot");)a++;for(;n<s.length&&!s[n].includes("DetermineComponentFrameRoot");)n++;if(a===f.length||n===s.length)for(a=f.length-1,n=s.length-1;1<=a&&0<=n&&f[a]!==s[n];)n--;for(;1<=a&&0<=n;a--,n--)if(f[a]!==s[n]){if(a!==1||n!==1)do if(a--,n--,0>n||f[a]!==s[n]){var v=`
`+f[a].replace(" at new "," at ");return t.displayName&&v.includes("<anonymous>")&&(v=v.replace("<anonymous>",t.displayName)),v}while(1<=a&&0<=n);break}}}finally{Tc=!1,Error.prepareStackTrace=e}return(e=t?t.displayName||t.name:"")?de(e):""}function Lh(t,l){switch(t.tag){case 26:case 27:case 5:return de(t.type);case 16:return de("Lazy");case 13:return t.child!==l&&l!==null?de("Suspense Fallback"):de("Suspense");case 19:return de("SuspenseList");case 0:case 15:return zc(t.type,!1);case 11:return zc(t.type.render,!1);case 1:return zc(t.type,!0);case 31:return de("Activity");case 30:return de("ViewTransition");default:return""}}function as(t){try{var l="",e=null;do l+=Lh(t,e),e=t,t=t.return;while(t);return l}catch(a){return`
Error generating stack: `+a.message+`
`+a.stack}}var of=Object.prototype.hasOwnProperty,mo=pt.unstable_scheduleCallback,wc=pt.unstable_cancelCallback,Xh=pt.unstable_shouldYield,Qh=pt.unstable_requestPaint,el=pt.unstable_now,Vh=pt.unstable_getCurrentPriorityLevel,Z0=pt.unstable_ImmediatePriority,K0=pt.unstable_UserBlockingPriority,ri=pt.unstable_NormalPriority,Zh=pt.unstable_LowPriority,J0=pt.unstable_IdlePriority,Kh=pt.log,Jh=pt.unstable_setDisableYieldValue,uu=null,al=null;function ye(t){if(typeof Kh=="function"&&Jh(t),al&&typeof al.setStrictMode=="function")try{al.setStrictMode(uu,t)}catch{}}var nl=Math.clz32?Math.clz32:Fh,kh=Math.log,Wh=Math.LN2;function Fh(t){return t>>>=0,t===0?32:31-(kh(t)/Wh|0)|0}var Tu=256,zu=262144,wu=4194304;function Xe(t){var l=t&42;if(l!==0)return l;switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:return 64;case 128:return 128;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:return t&-t;case 262144:case 524288:case 1048576:case 2097152:return t&3932160;case 4194304:case 8388608:case 16777216:case 33554432:return t&62914560;case 67108864:return 67108864;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 0;default:return t}}function Bi(t,l,e){var a=t.pendingLanes;if(a===0)return 0;var n=0,u=t.suspendedLanes,i=t.pingedLanes;t=t.warmLanes;var c=a&134217727;return c!==0?(a=c&~u,a!==0?n=Xe(a):(i&=c,i!==0?n=Xe(i):e||(e=c&~t,e!==0&&(n=Xe(e))))):(c=a&~u,c!==0?n=Xe(c):i!==0?n=Xe(i):e||(e=a&~t,e!==0&&(n=Xe(e)))),n===0?0:l!==0&&l!==n&&(l&u)===0&&(u=n&-n,e=l&-l,u>=e||u===32&&(e&4194048)!==0)?l:n}function iu(t,l){return(t.pendingLanes&~(t.suspendedLanes&~t.pingedLanes)&l)===0}function k0(t,l){(l&8)!==0&&(l|=l&32);var e=t.entangledLanes;if(e!==0)for(t=t.entanglements,e&=l;0<e;){var a=31-nl(e),n=1<<a;l|=t[a],e&=~n}return l}function $h(t,l){switch(t){case 1:case 2:case 4:case 8:case 64:return l+250;case 16:case 32:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return l+5e3;case 4194304:case 8388608:case 16777216:case 33554432:return-1;case 67108864:case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function W0(){var t=wu;return wu<<=1,(wu&62914560)===0&&(wu=4194304),t}function Nc(t){for(var l=[],e=0;31>e;e++)l.push(t);return l}function cu(t,l){t.pendingLanes|=l,l!==268435456&&(t.suspendedLanes=0,t.pingedLanes=0,t.warmLanes=0)}function Ih(t,l,e,a,n,u){var i=t.pendingLanes;t.pendingLanes=e,t.suspendedLanes=0,t.pingedLanes=0,t.warmLanes=0,t.expiredLanes&=e,t.entangledLanes&=e,t.errorRecoveryDisabledLanes&=e,t.shellSuspendCounter=0;var c=t.entanglements,f=t.expirationTimes,s=t.hiddenUpdates;for(e=i&~e;0<e;){var v=31-nl(e),g=1<<v;c[v]=0,f[v]=-1;var r=s[v];if(r!==null)for(s[v]=null,v=0;v<r.length;v++){var m=r[v];m!==null&&(m.lane&=-536870913)}e&=~g}a!==0&&F0(t,a,0),u!==0&&n===0&&t.tag!==0&&(t.suspendedLanes|=u&~(i&~l))}function F0(t,l,e){t.pendingLanes|=l,t.suspendedLanes&=~l;var a=31-nl(l);t.entangledLanes|=l,t.entanglements[a]=t.entanglements[a]|1073741824|e&261930}function $0(t,l){var e=t.entangledLanes|=l;for(t=t.entanglements;e;){var a=31-nl(e),n=1<<a;n&l|t[a]&l&&(t[a]|=l),e&=~n}}function I0(t,l){var e=l&-l;return e=(e&42)!==0?1:ho(e),(e&(t.suspendedLanes|l))!==0?0:e}function ho(t){switch(t){case 2:t=1;break;case 8:t=4;break;case 32:t=16;break;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:t=128;break;case 268435456:t=134217728;break;default:t=0}return t}function vo(t){return t&=-t,2<t?8<t?(t&134217727)!==0?32:268435456:8:2}function P0(){var t=K.p;return t!==0?t:(t=window.event,t===void 0?32:x1(t.type))}function ns(t,l){var e=K.p;try{return K.p=t,l()}finally{K.p=e}}var ue=Math.random().toString(36).slice(2),At="__reactFiber$"+ue,Ft="__reactProps$"+ue,an="__reactContainer$"+ue,us="__reactEvents$"+ue,Ph="__reactListeners$"+ue,tv="__reactHandles$"+ue,is="__reactResources$"+ue,fu="__reactMarker$"+ue,si="__reactLoad$"+ue;function qi(t){delete t[At],delete t[Ft],delete t[Ph],delete t[tv]}function Ze(t){var l;if(l=t[At])return l;for(var e=t.parentNode;e;){if(l=e[an]||e[At]){if(e=l.alternate,l.child!==null||e!==null&&e.child!==null)for(t=z0(t);t!==null;){if(e=t[At])return e;t=z0(t)}return l}t=e,e=t.parentNode}return null}function nn(t){if(t=t[At]||t[an]){var l=t.tag;if(l===5||l===6||l===13||l===31||l===26||l===27||l===3)return t}return null}function _n(t){var l=t.tag;if(l===5||l===26||l===27||l===6)return t.stateNode;throw Error(p(33))}function xa(t){var l=t[is];return l||(l=t[is]={hoistableStyles:new Map,hoistableScripts:new Map}),l}function zt(t){t[fu]=!0}function td(t){t[si]=void 0}var ld=new Set,ed={};function ca(t,l){Za(t,l),Za(t+"Capture",l)}function Za(t,l){for(ed[t]=l,t=0;t<l.length;t++)ld.add(l[t])}var lv=RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"),cs={},fs={};function ev(t){return of.call(fs,t)?!0:of.call(cs,t)?!1:lv.test(t)?fs[t]=!0:(cs[t]=!0,!1)}var Q=!1;function os(){var t=Q;return Q=!1,t}function Xu(t,l,e){if(ev(l))if(e===null)t.removeAttribute(l);else{switch(typeof e){case"undefined":case"function":case"symbol":t.removeAttribute(l);return;case"boolean":var a=l.toLowerCase().slice(0,5);if(a!=="data-"&&a!=="aria-"){t.removeAttribute(l);return}}t.setAttribute(l,e)}}function Nu(t,l,e){if(e===null)t.removeAttribute(l);else{switch(typeof e){case"undefined":case"function":case"symbol":case"boolean":t.removeAttribute(l);return}t.setAttribute(l,e)}}function Jl(t,l,e,a){if(a===null)t.removeAttribute(e);else{switch(typeof a){case"undefined":case"function":case"symbol":case"boolean":t.removeAttribute(e);return}t.setAttributeNS(l,e,a)}}function It(t){switch(typeof t){case"bigint":case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function ad(t){var l=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(l==="checkbox"||l==="radio")}function av(t,l,e){var a=Object.getOwnPropertyDescriptor(t.constructor.prototype,l);if(!t.hasOwnProperty(l)&&typeof a<"u"&&typeof a.get=="function"&&typeof a.set=="function"){var n=a.get,u=a.set;return Object.defineProperty(t,l,{configurable:!0,get:function(){return n.call(this)},set:function(i){e=""+i,u.call(this,i)}}),Object.defineProperty(t,l,{enumerable:a.enumerable}),{getValue:function(){return e},setValue:function(i){e=""+i},stopTracking:function(){t._valueTracker=null,delete t[l]}}}}function rf(t){if(!t._valueTracker){var l=ad(t)?"checked":"value";t._valueTracker=av(t,l,""+t[l])}}function nd(t){if(!t)return!1;var l=t._valueTracker;if(!l)return!0;var e=l.getValue(),a="";return t&&(a=ad(t)?t.checked?"true":"false":t.value),t=a,t!==e?(l.setValue(t),!0):!1}var nv=/[\n"\\]/g;function hl(t){return t.replace(nv,function(l){return"\\"+l.charCodeAt(0).toString(16)+" "})}function sf(t,l,e,a,n,u,i,c){t.name="",i!=null&&typeof i!="function"&&typeof i!="symbol"&&typeof i!="boolean"?t.type=i:t.removeAttribute("type"),l!=null?i==="number"?(l===0&&t.value===""||t.value!=l)&&(t.value=""+It(l)):t.value!==""+It(l)&&(t.value=""+It(l)):i!=="submit"&&i!=="reset"||t.removeAttribute("value"),l!=null?i==="number"&&t.value==l?_c(t,It(t.value)):_c(t,It(l)):e!=null?_c(t,It(e)):a!=null&&t.removeAttribute("value"),n==null&&u!=null&&(t.defaultChecked=!!u),n!=null&&(t.checked=n&&typeof n!="function"&&typeof n!="symbol"),c!=null&&typeof c!="function"&&typeof c!="symbol"&&typeof c!="boolean"?t.name=""+It(c):t.removeAttribute("name")}function ud(t,l,e,a,n,u,i,c){if(u!=null&&typeof u!="function"&&typeof u!="symbol"&&typeof u!="boolean"&&(t.type=u),l!=null||e!=null){if(!(u!=="submit"&&u!=="reset"||l!=null)){rf(t);return}e=e!=null?""+It(e):"",l=l!=null?""+It(l):e,c||l===t.value||(t.value=l),t.defaultValue=l}a=a??n,a=typeof a!="function"&&typeof a!="symbol"&&!!a,t.checked=c?t.checked:!!a,t.defaultChecked=!!a,i!=null&&typeof i!="function"&&typeof i!="symbol"&&typeof i!="boolean"&&(t.name=i),rf(t)}function _c(t,l){t.defaultValue!==""+l&&(t.defaultValue=""+l)}function Ha(t,l,e,a){if(t=t.options,l){l={};for(var n=0;n<e.length;n++)l["$"+e[n]]=!0;for(e=0;e<t.length;e++)n=l.hasOwnProperty("$"+t[e].value),t[e].selected!==n&&(t[e].selected=n),n&&a&&(t[e].defaultSelected=!0)}else{for(e=""+It(e),l=null,n=0;n<t.length;n++){if(t[n].value===e){t[n].selected=!0,a&&(t[n].defaultSelected=!0);return}l!==null||t[n].disabled||(l=t[n])}l!==null&&(l.selected=!0)}}function id(t,l,e){if(l!=null&&(l=""+It(l),l!==t.value&&(t.value=l),e==null)){t.defaultValue!==l&&(t.defaultValue=l);return}t.defaultValue=e!=null?""+It(e):""}function cd(t,l,e,a){if(l==null){if(a!=null){if(e!=null)throw Error(p(92));if(Nn(a)){if(1<a.length)throw Error(p(93));a=a[0]}e=a}e==null&&(e=""),l=e}e=It(l),t.defaultValue=e,a=t.textContent,a===e&&a!==""&&a!==null&&(t.value=a),rf(t)}function Ka(t,l){if(l){var e=t.firstChild;if(e&&e===t.lastChild&&e.nodeType===3){e.nodeValue=l;return}}t.textContent=l}var uv=new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));function rs(t,l,e){var a=l.indexOf("--")===0;e==null||typeof e=="boolean"||e===""?a?t.setProperty(l,""):l==="float"?t.cssFloat="":t[l]="":a?t.setProperty(l,e):typeof e!="number"||e===0||uv.has(l)?l==="float"?t.cssFloat=e:t[l]=(""+e).trim():t[l]=e+"px"}function fd(t,l,e){if(l!=null&&typeof l!="object")throw Error(p(62));if(t=t.style,e!=null){for(var a in e)!e.hasOwnProperty(a)||l!=null&&l.hasOwnProperty(a)||(a.indexOf("--")===0?t.setProperty(a,""):a==="float"?t.cssFloat="":t[a]="",Q=!0);for(var n in l)a=l[n],l.hasOwnProperty(n)&&e[n]!==a&&(rs(t,n,a),Q=!0)}else for(var u in l)l.hasOwnProperty(u)&&rs(t,u,l[u])}function go(t){if(t.indexOf("-")===-1)return!1;switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var iv=new Map([["acceptCharset","accept-charset"],["htmlFor","for"],["httpEquiv","http-equiv"],["crossOrigin","crossorigin"],["accentHeight","accent-height"],["alignmentBaseline","alignment-baseline"],["arabicForm","arabic-form"],["baselineShift","baseline-shift"],["capHeight","cap-height"],["clipPath","clip-path"],["clipRule","clip-rule"],["colorInterpolation","color-interpolation"],["colorInterpolationFilters","color-interpolation-filters"],["colorProfile","color-profile"],["colorRendering","color-rendering"],["dominantBaseline","dominant-baseline"],["enableBackground","enable-background"],["fillOpacity","fill-opacity"],["fillRule","fill-rule"],["floodColor","flood-color"],["floodOpacity","flood-opacity"],["fontFamily","font-family"],["fontSize","font-size"],["fontSizeAdjust","font-size-adjust"],["fontStretch","font-stretch"],["fontStyle","font-style"],["fontVariant","font-variant"],["fontWeight","font-weight"],["glyphName","glyph-name"],["glyphOrientationHorizontal","glyph-orientation-horizontal"],["glyphOrientationVertical","glyph-orientation-vertical"],["horizAdvX","horiz-adv-x"],["horizOriginX","horiz-origin-x"],["imageRendering","image-rendering"],["letterSpacing","letter-spacing"],["lightingColor","lighting-color"],["markerEnd","marker-end"],["markerMid","marker-mid"],["markerStart","marker-start"],["maskType","mask-type"],["overlinePosition","overline-position"],["overlineThickness","overline-thickness"],["paintOrder","paint-order"],["panose-1","panose-1"],["pointerEvents","pointer-events"],["renderingIntent","rendering-intent"],["shapeRendering","shape-rendering"],["stopColor","stop-color"],["stopOpacity","stop-opacity"],["strikethroughPosition","strikethrough-position"],["strikethroughThickness","strikethrough-thickness"],["strokeDasharray","stroke-dasharray"],["strokeDashoffset","stroke-dashoffset"],["strokeLinecap","stroke-linecap"],["strokeLinejoin","stroke-linejoin"],["strokeMiterlimit","stroke-miterlimit"],["strokeOpacity","stroke-opacity"],["strokeWidth","stroke-width"],["textAnchor","text-anchor"],["textDecoration","text-decoration"],["textRendering","text-rendering"],["transformOrigin","transform-origin"],["underlinePosition","underline-position"],["underlineThickness","underline-thickness"],["unicodeBidi","unicode-bidi"],["unicodeRange","unicode-range"],["unitsPerEm","units-per-em"],["vAlphabetic","v-alphabetic"],["vHanging","v-hanging"],["vIdeographic","v-ideographic"],["vMathematical","v-mathematical"],["vectorEffect","vector-effect"],["vertAdvY","vert-adv-y"],["vertOriginX","vert-origin-x"],["vertOriginY","vert-origin-y"],["wordSpacing","word-spacing"],["writingMode","writing-mode"],["xmlnsXlink","xmlns:xlink"],["xHeight","x-height"]]),cv=/^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;function Qu(t){return cv.test(""+t)?"javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')":t}function ql(){}var df=null;function yo(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var Na=null,Ba=null;function ss(t){var l=nn(t);if(l&&(t=l.stateNode)){var e=t[Ft]||null;t:switch(t=l.stateNode,l.type){case"input":if(sf(t,e.value,e.defaultValue,e.defaultValue,e.checked,e.defaultChecked,e.type,e.name),l=e.name,e.type==="radio"&&l!=null){for(e=t;e.parentNode;)e=e.parentNode;for(e=e.querySelectorAll('input[name="'+hl(""+l)+'"][type="radio"]'),l=0;l<e.length;l++){var a=e[l];if(a!==t&&a.form===t.form){var n=a[Ft]||null;if(!n)throw Error(p(90));sf(a,n.value,n.defaultValue,n.defaultValue,n.checked,n.defaultChecked,n.type,n.name)}}for(l=0;l<e.length;l++)a=e[l],a.form===t.form&&nd(a)}break t;case"textarea":id(t,e.value,e.defaultValue);break t;case"select":l=e.value,l!=null&&Ha(t,!!e.multiple,l,!1)}}}var Ac=!1;function od(t,l,e){if(Ac)return t(l,e);Ac=!0;try{var a=t(l);return a}finally{if(Ac=!1,(Na!==null||Ba!==null)&&($i(),Na&&(l=Na,t=Ba,Ba=Na=null,ss(l),t)))for(l=0;l<t.length;l++)ss(t[l])}}function Qn(t,l){var e=t.stateNode;if(e===null)return null;var a=e[Ft]||null;if(a===null)return null;e=a[l];t:switch(l){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(a=!a.disabled)||(t=t.type,a=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!a;break t;default:t=!1}if(t)return null;if(e&&typeof e!="function")throw Error(p(231,l,typeof e));return e}var Pl=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),mf=!1;if(Pl)try{ga={},Object.defineProperty(ga,"passive",{get:function(){mf=!0}}),window.addEventListener("test",ga,ga),window.removeEventListener("test",ga,ga)}catch{mf=!1}var ga,be=null,bo=null,Vu=null;function rd(){if(Vu)return Vu;var t,l=bo,e=l.length,a,n="value"in be?be.value:be.textContent,u=n.length;for(t=0;t<e&&l[t]===n[t];t++);var i=e-t;for(a=1;a<=i&&l[e-a]===n[u-a];a++);return Vu=n.slice(t,1<a?1-a:void 0)}function Zu(t){var l=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&l===13&&(t=13)):t=l,t===10&&(t=13),32<=t||t===13?t:0}function _u(){return!0}function ds(){return!1}function Qt(t){function l(e,a,n,u,i){this._reactName=e,this._targetInst=n,this.type=a,this.nativeEvent=u,this.target=i,this.currentTarget=null;for(var c in t)t.hasOwnProperty(c)&&(e=t[c],this[c]=e?e(u):u[c]);return this.isDefaultPrevented=(u.defaultPrevented!=null?u.defaultPrevented:u.returnValue===!1)?_u:ds,this.isPropagationStopped=ds,this}return tt(l.prototype,{preventDefault:function(){this.defaultPrevented=!0;var e=this.nativeEvent;e&&(e.preventDefault?e.preventDefault():typeof e.returnValue!="unknown"&&(e.returnValue=!1),this.isDefaultPrevented=_u)},stopPropagation:function(){var e=this.nativeEvent;e&&(e.stopPropagation?e.stopPropagation():typeof e.cancelBubble!="unknown"&&(e.cancelBubble=!0),this.isPropagationStopped=_u)},persist:function(){},isPersistent:_u}),l}var Ye={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Yi=Qt(Ye),ou=tt({},Ye,{view:0,detail:0}),fv=Qt(ou),Oc,Mc,pn,ji=tt({},ou,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:po,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==pn&&(pn&&t.type==="mousemove"?(Oc=t.screenX-pn.screenX,Mc=t.screenY-pn.screenY):Mc=Oc=0,pn=t),Oc)},movementY:function(t){return"movementY"in t?t.movementY:Mc}}),ms=Qt(ji),ov=tt({},ji,{dataTransfer:0}),rv=Qt(ov),sv=tt({},ou,{relatedTarget:0}),Cc=Qt(sv),dv=tt({},Ye,{animationName:0,elapsedTime:0,pseudoElement:0}),mv=Qt(dv),hv=tt({},Ye,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),vv=Qt(hv),gv=tt({},Ye,{data:0}),hs=Qt(gv),yv={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},bv={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},pv={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Sv(t){var l=this.nativeEvent;return l.getModifierState?l.getModifierState(t):(t=pv[t])?!!l[t]:!1}function po(){return Sv}var Ev=tt({},ou,{key:function(t){if(t.key){var l=yv[t.key]||t.key;if(l!=="Unidentified")return l}return t.type==="keypress"?(t=Zu(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?bv[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:po,charCode:function(t){return t.type==="keypress"?Zu(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?Zu(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),Tv=Qt(Ev),zv=tt({},ji,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),vs=Qt(zv),wv=tt({},Ye,{submitter:0}),Nv=Qt(wv),_v=tt({},ou,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:po}),Av=Qt(_v),Ov=tt({},Ye,{propertyName:0,elapsedTime:0,pseudoElement:0}),Mv=Qt(Ov),Cv=tt({},ji,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),Dv=Qt(Cv),Uv=tt({},Ye,{newState:0,oldState:0,source:0}),Rv=Qt(Uv),xv=[9,13,27,32],So=Pl&&"CompositionEvent"in window,Mn=null;Pl&&"documentMode"in document&&(Mn=document.documentMode);var Hv=Pl&&"TextEvent"in window&&!Mn,sd=Pl&&(!So||Mn&&8<Mn&&11>=Mn),gs=" ",ys=!1;function dd(t,l){switch(t){case"keyup":return xv.indexOf(l.keyCode)!==-1;case"keydown":return l.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function md(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var _a=!1;function Bv(t,l){switch(t){case"compositionend":return md(l);case"keypress":return l.which!==32?null:(ys=!0,gs);case"textInput":return t=l.data,t===gs&&ys?null:t;default:return null}}function qv(t,l){if(_a)return t==="compositionend"||!So&&dd(t,l)?(t=rd(),Vu=bo=be=null,_a=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(l.ctrlKey||l.altKey||l.metaKey)||l.ctrlKey&&l.altKey){if(l.char&&1<l.char.length)return l.char;if(l.which)return String.fromCharCode(l.which)}return null;case"compositionend":return sd&&l.locale!=="ko"?null:l.data;default:return null}}var Yv={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function bs(t){var l=t&&t.nodeName&&t.nodeName.toLowerCase();return l==="input"?!!Yv[t.type]:l==="textarea"}function hd(t,l,e,a){Na?Ba?Ba.push(a):Ba=[a]:Na=a,l=Ri(l,"onChange"),0<l.length&&(e=new Yi("onChange","change",null,e,a),t.push({event:e,listeners:l}))}var Cn=null,Vn=null;function jv(t){o1(t,0)}function Gi(t){var l=_n(t);if(nd(l))return t}function ps(t,l){if(t==="change")return l}var vd=!1;Pl&&(Pl?(Ou="oninput"in document,Ou||(Dc=document.createElement("div"),Dc.setAttribute("oninput","return;"),Ou=typeof Dc.oninput=="function"),Au=Ou):Au=!1,vd=Au&&(!document.documentMode||9<document.documentMode));var Au,Ou,Dc;function Ss(){Cn&&(Cn.detachEvent("onpropertychange",gd),Vn=Cn=null)}function gd(t){if(t.propertyName==="value"&&Gi(Vn)){var l=[];hd(l,Vn,t,yo(t)),od(jv,l)}}function Gv(t,l,e){t==="focusin"?(Ss(),Cn=l,Vn=e,Cn.attachEvent("onpropertychange",gd)):t==="focusout"&&Ss()}function Lv(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return Gi(Vn)}function Xv(t,l){if(t==="click")return Gi(l)}function Qv(t,l){if(t==="input"||t==="change")return Gi(l)}function Vv(t,l){return t===l&&(t!==0||1/t===1/l)||t!==t&&l!==l}var il=typeof Object.is=="function"?Object.is:Vv;function Zn(t,l){if(il(t,l))return!0;if(typeof t!="object"||t===null||typeof l!="object"||l===null)return!1;var e=Object.keys(t),a=Object.keys(l);if(e.length!==a.length)return!1;for(a=0;a<e.length;a++){var n=e[a];if(!of.call(l,n)||!il(t[n],l[n]))return!1}return!0}function hf(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Es(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function Ts(t,l){var e=Es(t);t=0;for(var a;e;){if(e.nodeType===3){if(a=t+e.textContent.length,t<=l&&a>=l)return{node:e,offset:l-t};t=a}t:{for(;e;){if(e.nextSibling){e=e.nextSibling;break t}e=e.parentNode}e=void 0}e=Es(e)}}function yd(t,l){return t&&l?t===l?!0:t&&t.nodeType===3?!1:l&&l.nodeType===3?yd(t,l.parentNode):"contains"in t?t.contains(l):t.compareDocumentPosition?!!(t.compareDocumentPosition(l)&16):!1:!1}function bd(t){t=t!=null&&t.ownerDocument!=null&&t.ownerDocument.defaultView!=null?t.ownerDocument.defaultView:window;for(var l=hf(t.document);l instanceof t.HTMLIFrameElement;){try{var e=typeof l.contentWindow.location.href=="string"}catch{e=!1}if(e)t=l.contentWindow;else break;l=hf(t.document)}return l}function Eo(t){var l=t&&t.nodeName&&t.nodeName.toLowerCase();return l&&(l==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||l==="textarea"||t.contentEditable==="true")}var Zv=Pl&&"documentMode"in document&&11>=document.documentMode,Aa=null,vf=null,Dn=null,gf=!1;function zs(t,l,e){var a=e.window===e?e.document:e.nodeType===9?e:e.ownerDocument;gf||Aa==null||Aa!==hf(a)||(a=Aa,"selectionStart"in a&&Eo(a)?a={start:a.selectionStart,end:a.selectionEnd}:(a=(a.ownerDocument&&a.ownerDocument.defaultView||window).getSelection(),a={anchorNode:a.anchorNode,anchorOffset:a.anchorOffset,focusNode:a.focusNode,focusOffset:a.focusOffset}),Dn&&Zn(Dn,a)||(Dn=a,a=Ri(vf,"onSelect"),0<a.length&&(l=new Yi("onSelect","select",null,l,e),t.push({event:l,listeners:a}),l.target=Aa)))}function Ge(t,l){var e={};return e[t.toLowerCase()]=l.toLowerCase(),e["Webkit"+t]="webkit"+l,e["Moz"+t]="moz"+l,e}var Oa={animationend:Ge("Animation","AnimationEnd"),animationiteration:Ge("Animation","AnimationIteration"),animationstart:Ge("Animation","AnimationStart"),transitionrun:Ge("Transition","TransitionRun"),transitionstart:Ge("Transition","TransitionStart"),transitioncancel:Ge("Transition","TransitionCancel"),transitionend:Ge("Transition","TransitionEnd")},Uc={},pd={};Pl&&(pd=document.createElement("div").style,"AnimationEvent"in window||(delete Oa.animationend.animation,delete Oa.animationiteration.animation,delete Oa.animationstart.animation),"TransitionEvent"in window||delete Oa.transitionend.transition);function fa(t){if(Uc[t])return Uc[t];if(!Oa[t])return t;var l=Oa[t],e;for(e in l)if(l.hasOwnProperty(e)&&e in pd)return Uc[t]=l[e];return t}var Sd=fa("animationend"),Ed=fa("animationiteration"),Td=fa("animationstart"),Kv=fa("transitionrun"),Jv=fa("transitionstart"),kv=fa("transitioncancel"),zd=fa("transitionend"),wd=new Map,yf="abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");yf.push("scrollEnd");function _l(t,l){wd.set(t,l),ca(l,[t])}var Wv=0;function te(t,l){if(t.name!=null&&t.name!=="auto")return t.name;if(l.autoName!==null)return l.autoName;t=Nl.identifierPrefix;var e=Wv++;return t="_"+t+"t_"+e.toString(32)+"_",l.autoName=t}function ws(t){if(t==null||typeof t=="string")return t;var l=null,e=Qa;if(e!==null)for(var a=0;a<e.length;a++){var n=t[e[a]];if(n!=null){if(n==="none")return"none";l=l==null?n:l+(" "+n)}}return l??t.default}function ie(t,l){return t=ws(t),l=ws(l),l==null?t==="auto"?null:t:l==="auto"?null:l}var di=typeof reportError=="function"?reportError:function(t){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var l=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof t=="object"&&t!==null&&typeof t.message=="string"?String(t.message):String(t),error:t});if(!window.dispatchEvent(l))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",t);return}console.error(t)},sl=[],Ma=0,To=0;function Li(){for(var t=Ma,l=To=Ma=0;l<t;){var e=sl[l];sl[l++]=null;var a=sl[l];sl[l++]=null;var n=sl[l];sl[l++]=null;var u=sl[l];if(sl[l++]=null,a!==null&&n!==null){var i=a.pending;i===null?n.next=n:(n.next=i.next,i.next=n),a.pending=n}u!==0&&Nd(e,n,u)}}function Xi(t,l,e,a){sl[Ma++]=t,sl[Ma++]=l,sl[Ma++]=e,sl[Ma++]=a,To|=a,t.lanes|=a,t=t.alternate,t!==null&&(t.lanes|=a)}function zo(t,l,e,a){return Xi(t,l,e,a),mi(t)}function oa(t,l){return Xi(t,null,null,l),mi(t)}function Nd(t,l,e){t.lanes|=e;var a=t.alternate;a!==null&&(a.lanes|=e);for(var n=!1,u=t.return;u!==null;)u.childLanes|=e,a=u.alternate,a!==null&&(a.childLanes|=e),u.tag===22&&(t=u.stateNode,t===null||t._visibility&1||(n=!0)),t=u,u=u.return;return t.tag===3?(u=t.stateNode,n&&l!==null&&(n=31-nl(e),t=u.hiddenUpdates,a=t[n],a===null?t[n]=[l]:a.push(l),l.lane=e|536870912),u):null}function mi(t){if(50<Ln)throw Ln=0,li=null,Error(p(185));for(var l=t.return;l!==null;)t=l,l=t.return;return t.tag===3?t.stateNode:null}var Ca={};function Fv(t,l,e,a){this.tag=t,this.key=e,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.refCleanup=this.ref=null,this.pendingProps=l,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=a,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Jt(t,l,e,a){return new Fv(t,l,e,a)}function wo(t){return t=t.prototype,!(!t||!t.isReactComponent)}function $l(t,l){var e=t.alternate;return e===null?(e=Jt(t.tag,l,t.key,t.mode),e.elementType=t.elementType,e.type=t.type,e.stateNode=t.stateNode,e.alternate=t,t.alternate=e):(e.pendingProps=l,e.type=t.type,e.flags=0,e.subtreeFlags=0,e.deletions=null),e.flags=t.flags&1206910976,e.childLanes=t.childLanes,e.lanes=t.lanes,e.child=t.child,e.memoizedProps=t.memoizedProps,e.memoizedState=t.memoizedState,e.updateQueue=t.updateQueue,l=t.dependencies,e.dependencies=l===null?null:{lanes:l.lanes,firstContext:l.firstContext},e.sibling=t.sibling,e.index=t.index,e.ref=t.ref,e.refCleanup=t.refCleanup,e}function _d(t,l){t.flags&=1206910978;var e=t.alternate;return e===null?(t.childLanes=0,t.lanes=l,t.child=null,t.subtreeFlags=0,t.memoizedProps=null,t.memoizedState=null,t.updateQueue=null,t.dependencies=null,t.stateNode=null):(t.childLanes=e.childLanes,t.lanes=e.lanes,t.child=e.child,t.subtreeFlags=0,t.deletions=null,t.memoizedProps=e.memoizedProps,t.memoizedState=e.memoizedState,t.updateQueue=e.updateQueue,t.type=e.type,l=e.dependencies,t.dependencies=l===null?null:{lanes:l.lanes,firstContext:l.firstContext}),t}function Ku(t,l,e,a,n,u){var i=0;if(a=t,typeof a=="function")wo(a)&&(i=1);else if(typeof a=="string")i=Ty(t,e,Gl.current)?26:t==="html"||t==="head"||t==="body"?27:5;else t:switch(a){case af:return t=Jt(31,e,l,n),t.elementType=af,t.lanes=u,t;case za:return ke(e.children,n,u,l);case Q0:i=8,n|=24;break;case tf:return t=Jt(12,e,l,n|2),t.elementType=tf,t.lanes=u,t;case lf:return t=Jt(13,e,l,n),t.elementType=lf,t.lanes=u,t;case ef:return t=Jt(19,e,l,n),t.elementType=ef,t.lanes=u,t;case qh:case nf:return t=n|32,t=Jt(30,e,l,t),t.elementType=nf,t.lanes=u,t.stateNode={autoName:null,paired:null,clones:null,ref:null},t;default:if(typeof a=="object"&&a!==null)switch(a.$$typeof){case Bl:i=10;break t;case V0:i=9;break t;case ro:i=11;break t;case so:i=14;break t;case he:i=16,a=null;break t}i=29,e=Error(p(130,t===null?"null":typeof t,"")),a=null}return l=Jt(i,e,l,n),l.elementType=t,l.type=a,l.lanes=u,l}function ke(t,l,e,a){return t=Jt(7,t,a,l),t.lanes=e,t}function Rc(t,l,e){return t=Jt(6,t,null,l),t.lanes=e,t}function Ad(t){var l=Jt(18,null,null,0);return l.stateNode=t,l}function xc(t,l,e){return l=Jt(4,t.children!==null?t.children:[],t.key,l),l.lanes=e,l.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},l}var Ns=new WeakMap;function vl(t,l){if(typeof t=="object"&&t!==null){var e=Ns.get(t);return e!==void 0?e:(l={value:t,source:l,stack:as(l)},Ns.set(t,l),l)}return{value:t,source:l,stack:as(l)}}var Da=[],Ua=0,hi=null,Kn=0,dl=[],ml=0,Re=null,Yl=1,jl="";function Wl(t,l){Da[Ua++]=Kn,Da[Ua++]=hi,hi=t,Kn=l}function Od(t,l,e){dl[ml++]=Yl,dl[ml++]=jl,dl[ml++]=Re,Re=t;var a=Yl;t=jl;var n=32-nl(a)-1;a&=~(1<<n),e+=1;var u=32-nl(l)+n;if(30<u){var i=n-n%5;u=(a&(1<<i)-1).toString(32),a>>=i,n-=i,Yl=1<<32-nl(l)+n|e<<n|a,jl=u+t}else Yl=1<<u|e<<n|a,jl=t}function Qi(t){t.return!==null&&(Wl(t,1),Od(t,1,0))}function No(t){for(;t===hi;)hi=Da[--Ua],Da[Ua]=null,Kn=Da[--Ua],Da[Ua]=null;for(;t===Re;)Re=dl[--ml],dl[ml]=null,jl=dl[--ml],dl[ml]=null,Yl=dl[--ml],dl[ml]=null}function Md(t,l){dl[ml++]=Yl,dl[ml++]=jl,dl[ml++]=Re,Yl=l.id,jl=l.overflow,Re=t}var wt=null,at=null,q=!1,we=null,gl=!1,bf=Error(p(519));function xe(t){var l=Error(p(418,1<arguments.length&&arguments[1]!==void 0&&arguments[1]?"text":"HTML",""));throw Jn(vl(l,t)),bf}function _s(t){var l=t.stateNode,e=t.type,a=t.memoizedProps;switch(l[At]=t,l[Ft]=a,e){case"dialog":j("cancel",l),j("close",l);break;case"iframe":case"object":case"embed":j("load",l);break;case"video":case"audio":for(e=0;e<$n.length;e++)j($n[e],l);break;case"source":j("error",l);break;case"img":case"image":case"link":j("error",l),j("load",l);break;case"details":j("toggle",l);break;case"input":j("invalid",l),ud(l,a.value,a.defaultValue,a.checked,a.defaultChecked,a.type,a.name,!0);break;case"select":j("invalid",l);break;case"textarea":j("invalid",l),cd(l,a.value,a.defaultValue,a.children)}e=a.children,typeof e!="string"&&typeof e!="number"&&typeof e!="bigint"||l.textContent===""+e||a.suppressHydrationWarning===!0||s1(l.textContent,e)?(a.popover!=null&&(j("beforetoggle",l),j("toggle",l)),a.onScroll!=null&&j("scroll",l),a.onScrollEnd!=null&&j("scrollend",l),a.onClick!=null&&(l.onclick=ql),l=!0):l=!1,l||xe(t,!0)}function vi(t){for(wt=t.return;wt;)switch(wt.tag){case 5:case 31:case 13:gl=!1;return;case 27:case 3:gl=!0;return;default:wt=wt.return}}function ya(t){if(t!==wt)return!1;if(!q)return vi(t),q=!0,!1;var l=t.tag,e;if((e=l!==3&&l!==27)&&((e=l===5)&&(e=t.type,e=!(e!=="form"&&e!=="button")||eo(t.type,t.memoizedProps)),e=!e),e&&at&&xe(t),vi(t),l===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(p(317));at=T0(t)}else if(l===31){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(p(317));at=T0(t)}else l===27?(l=at,je(t.type)?(t=io,io=null,at=t):at=l):at=wt?yl(t.stateNode.nextSibling):null;return!0}function Ie(){at=wt=null,q=!1}function Hc(){var t=we;return t!==null&&(Zt===null?Zt=t:Zt.push.apply(Zt,t),we=null),t}function Jn(t){we===null?we=[t]:we.push(t)}var pf=Ql(null),ra=null,Fl=null;function pe(t,l,e){nt(pf,l._currentValue),l._currentValue=e}function Il(t){t._currentValue=pf.current,Mt(pf)}function Ju(t,l,e){for(;t!==null;){var a=t.alternate;if((t.childLanes&l)!==l?(t.childLanes|=l,a!==null&&(a.childLanes|=l)):a!==null&&(a.childLanes&l)!==l&&(a.childLanes|=l),t===e)break;t=t.return}}function Sf(t,l,e,a){var n=t.child;for(n!==null&&(n.return=t);n!==null;){var u=n.dependencies;if(u!==null){var i=n.child;u=u.firstContext;t:for(;u!==null;){var c=u;u=n;for(var f=0;f<l.length;f++)if(c.context===l[f]){u.lanes|=e,c=u.alternate,c!==null&&(c.lanes|=e),Ju(u.return,e,t),a||(i=null);break t}u=c.next}}else if(n.tag===18){if(i=n.return,i===null)throw Error(p(341));i.lanes|=e,u=i.alternate,u!==null&&(u.lanes|=e),Ju(i,e,t),i=null}else n.tag===13&&n.memoizedState!==null&&n.memoizedState.dehydrated===null?(n.lanes|=e,i=n.alternate,i!==null&&(i.lanes|=e),Ju(n.return,e,t),i=n.child,i=i!==null?i.sibling:null):i=n.child;if(i!==null)i.return=n;else for(i=n;i!==null;){if(i===t){i=null;break}if(n=i.sibling,n!==null){n.return=i.return,i=n;break}i=i.return}n=i}}function Pe(t,l,e,a){t=null;for(var n=l,u=!1;n!==null;){if(!u){if((n.flags&524288)!==0)u=!0;else if((n.flags&262144)!==0)break}if(n.tag===10){var i=n.alternate;if(i===null)throw Error(p(387));if(i=i.memoizedProps,i!==null){var c=n.type;il(n.pendingProps.value,i.value)||(t!==null?t.push(c):t=[c])}}else if(n===ci.current){if(i=n.alternate,i===null)throw Error(p(387));i.memoizedState.memoizedState!==n.memoizedState.memoizedState&&(t!==null?t.push(tn):t=[tn])}n=n.return}return t!==null&&Sf(l,t,e,a),l.flags|=262144,t!==null}function gi(t){for(t=t.firstContext;t!==null;){if(!il(t.context._currentValue,t.memoizedValue))return!0;t=t.next}return!1}function ta(t){ra=t,Fl=null,t=t.dependencies,t!==null&&(t.firstContext=null)}function Ot(t){return Cd(ra,t)}function Mu(t,l){return ra===null&&ta(t),Cd(t,l)}function Cd(t,l){var e=l._currentValue;if(l={context:l,memoizedValue:e,next:null},Fl===null){if(t===null)throw Error(p(308));Fl=l,t.dependencies={lanes:0,firstContext:l},t.flags|=524288}else Fl=Fl.next=l;return e}var $v=typeof AbortController<"u"?AbortController:function(){var t=[],l=this.signal={aborted:!1,addEventListener:function(e,a){t.push(a)}};this.abort=function(){l.aborted=!0,t.forEach(function(e){return e()})}},Iv=pt.unstable_scheduleCallback,Pv=pt.unstable_NormalPriority,ht={$$typeof:Bl,Consumer:null,Provider:null,_currentValue:null,_currentValue2:null,_threadCount:0};function _o(){return{controller:new $v,data:new Map,refCount:0}}function ru(t){t.refCount--,t.refCount===0&&Iv(Pv,function(){t.controller.abort()})}function As(t,l){if((t.pendingLanes&4194048)!==0){var e=t.transitionTypes;for(e===null&&(e=t.transitionTypes=[]),t=0;t<l.length;t++){var a=l[t];e.indexOf(a)===-1&&e.push(a)}}}var An=null;function tg(t){var l=t.transitionTypes;return t.transitionTypes=null,l}var Un=null,Ef=0,la=0,qa=null;function lg(t,l){if(Un===null){var e=Un=[];Ef=0,la=tr(),qa={status:"pending",value:void 0,then:function(a){e.push(a)}}}return Ef++,l.then(Os,Os),l}function Os(){if(--Ef===0&&(An=null,Un!==null)){qa!==null&&(qa.status="fulfilled");var t=Un;Un=null,la=0,qa=null;for(var l=0;l<t.length;l++)(0,t[l])()}}function eg(t,l){var e=[],a={status:"pending",value:null,reason:null,then:function(n){e.push(n)}};return t.then(function(){a.status="fulfilled",a.value=l;for(var n=0;n<e.length;n++)(0,e[n])(l)},function(n){for(a.status="rejected",a.reason=n,n=0;n<e.length;n++)(0,e[n])(void 0)}),a}var Ms=D.S;D.S=function(t,l){if(km=el(),typeof l=="object"&&l!==null&&typeof l.then=="function"&&lg(t,l),An!==null)for(var e=$a;e!==null;)As(e,An),e=e.next;if(e=t.types,e!==null){for(var a=$a;a!==null;)As(a,e),a=a.next;if(la!==0){a=An,a===null&&(a=An=[]);for(var n=0;n<e.length;n++){var u=e[n];a.indexOf(u)===-1&&a.push(u)}}}Ms!==null&&Ms(t,l)};var We=Ql(null);function Ao(){var t=We.current;return t!==null?t:P.pooledCache}function ku(t,l){l===null?nt(We,We.current):nt(We,l.pool)}function Dd(){var t=Ao();return t===null?null:{parent:ht._currentValue,pool:t}}var un=Error(p(460)),Oo=Error(p(474)),Vi=Error(p(542)),yi={then:function(){}};function Cs(t){return t=t.status,t==="fulfilled"||t==="rejected"}function Ud(t,l,e){switch(e=t[e],e===void 0?t.push(l):e!==l&&(l.then(ql,ql),l=e),l.status){case"fulfilled":return l.value;case"rejected":throw t=l.reason,Us(t),t===void 0&&!("reason"in l)?Error(p(600)):t;default:if(typeof l.status=="string")l.then(ql,ql);else{if(t=P,t!==null&&100<t.shellSuspendCounter)throw Error(p(482));t=l,t.status="pending",t.then(function(a){if(l.status==="pending"){var n=l;n.status="fulfilled",n.value=a}},function(a){if(l.status==="pending"){var n=l;n.status="rejected",n.reason=a}})}switch(l.status){case"fulfilled":return l.value;case"rejected":throw t=l.reason,Us(t),t}throw Fe=l,un}}function Qe(t){try{var l=t._init;return l(t._payload)}catch(e){throw e!==null&&typeof e=="object"&&typeof e.then=="function"?(Fe=e,un):e}}var Fe=null;function Ds(){if(Fe===null)throw Error(p(459));var t=Fe;return Fe=null,t}function Us(t){if(t===un||t===Vi)throw Error(p(483))}var Ya=null,kn=0;function Cu(t){var l=kn;return kn+=1,Ya===null&&(Ya=[]),Ud(Ya,t,l)}function se(t,l){l=l.props.ref,t.ref=l!==void 0?l:null}function Du(t,l){throw l.$$typeof===Bh?Error(p(525)):(t=Object.prototype.toString.call(l),Error(p(31,t==="[object Object]"?"object with keys {"+Object.keys(l).join(", ")+"}":t)))}function Rd(t){function l(d,o){if(t){var h=d.deletions;h===null?(d.deletions=[o],d.flags|=16):h.push(o)}}function e(d,o){if(!t)return null;for(;o!==null;)l(d,o),o=o.sibling;return null}function a(d){for(var o=new Map;d!==null;)d.key===null?o.set(d.index,d):o.set(d.key,d),d=d.sibling;return o}function n(d,o){return d=$l(d,o),d.index=0,d.sibling=null,d}function u(d,o,h){return d.index=h,t?(h=d.alternate,h!==null?(h=h.index,h<o?(d.flags|=2,o):h):(d.flags|=134217730,o)):(d.flags|=1048576,o)}function i(d){return t&&d.alternate===null&&(d.flags|=134217730),d}function c(d,o,h,y){return o===null||o.tag!==6?(o=Rc(h,d.mode,y),o.return=d,o):(o=n(o,h),o.return=d,o)}function f(d,o,h,y){var z=h.type;return z===za?(d=v(d,o,h.props.children,y,h.key),se(d,h),d):o!==null&&(o.elementType===z||typeof z=="object"&&z!==null&&z.$$typeof===he&&Qe(z)===o.type)?(o=n(o,h.props),se(o,h),o.return=d,o):(o=Ku(h.type,h.key,h.props,null,d.mode,y),se(o,h),o.return=d,o)}function s(d,o,h,y){return o===null||o.tag!==4||o.stateNode.containerInfo!==h.containerInfo||o.stateNode.implementation!==h.implementation?(o=xc(h,d.mode,y),o.return=d,o):(o=n(o,h.children||[]),o.return=d,o)}function v(d,o,h,y,z){return o===null||o.tag!==7?(o=ke(h,d.mode,y,z),o.return=d,o):(o=n(o,h),o.return=d,o)}function g(d,o,h){if(typeof o=="string"&&o!==""||typeof o=="number"||typeof o=="bigint")return o=Rc(""+o,d.mode,h),o.return=d,o;if(typeof o=="object"&&o!==null){switch(o.$$typeof){case Eu:return h=Ku(o.type,o.key,o.props,null,d.mode,h),se(h,o),h.return=d,h;case wn:return o=xc(o,d.mode,h),o.return=d,o;case he:return o=Qe(o),g(d,o,h)}if(Nn(o)||bn(o))return o=ke(o,d.mode,h,null),o.return=d,o;if(typeof o.then=="function")return g(d,Cu(o),h);if(o.$$typeof===Bl)return g(d,Mu(d,o),h);Du(d,o)}return null}function r(d,o,h,y){var z=o!==null?o.key:null;if(typeof h=="string"&&h!==""||typeof h=="number"||typeof h=="bigint")return z!==null?null:c(d,o,""+h,y);if(typeof h=="object"&&h!==null){switch(h.$$typeof){case Eu:return h.key===z?f(d,o,h,y):null;case wn:return h.key===z?s(d,o,h,y):null;case he:return h=Qe(h),r(d,o,h,y)}if(Nn(h)||bn(h))return z!==null?null:v(d,o,h,y,null);if(typeof h.then=="function")return r(d,o,Cu(h),y);if(h.$$typeof===Bl)return r(d,o,Mu(d,h),y);Du(d,h)}return null}function m(d,o,h,y,z){if(typeof y=="string"&&y!==""||typeof y=="number"||typeof y=="bigint")return d=d.get(h)||null,c(o,d,""+y,z);if(typeof y=="object"&&y!==null){switch(y.$$typeof){case Eu:return d=d.get(y.key===null?h:y.key)||null,f(o,d,y,z);case wn:return d=d.get(y.key===null?h:y.key)||null,s(o,d,y,z);case he:return y=Qe(y),m(d,o,h,y,z)}if(Nn(y)||bn(y))return d=d.get(h)||null,v(o,d,y,z,null);if(typeof y.then=="function")return m(d,o,h,Cu(y),z);if(y.$$typeof===Bl)return m(d,o,h,Mu(o,y),z);Du(o,y)}return null}function E(d,o,h,y){for(var z=null,R=null,N=o,O=o=0,X=null;N!==null&&O<h.length;O++){N.index>O?(X=N,N=null):X=N.sibling;var U=r(d,N,h[O],y);if(U===null){N===null&&(N=X);break}t&&N&&U.alternate===null&&l(d,N),o=u(U,o,O),R===null?z=U:R.sibling=U,R=U,N=X}if(O===h.length)return e(d,N),q&&Wl(d,O),z;if(N===null){for(;O<h.length;O++)N=g(d,h[O],y),N!==null&&(o=u(N,o,O),R===null?z=N:R.sibling=N,R=N);return q&&Wl(d,O),z}for(N=a(N);O<h.length;O++)X=m(N,d,O,h[O],y),X!==null&&(t&&(U=X.alternate,U!==null&&N.delete(U.key===null?O:U.key)),o=u(X,o,O),R===null?z=X:R.sibling=X,R=X);return t&&N.forEach(function(ft){return l(d,ft)}),q&&Wl(d,O),z}function S(d,o,h,y){if(h==null)throw Error(p(151));for(var z=null,R=null,N=o,O=o=0,X=null,U=h.next();N!==null&&!U.done;O++,U=h.next()){N.index>O?(X=N,N=null):X=N.sibling;var ft=r(d,N,U.value,y);if(ft===null){N===null&&(N=X);break}t&&N&&ft.alternate===null&&l(d,N),o=u(ft,o,O),R===null?z=ft:R.sibling=ft,R=ft,N=X}if(U.done)return e(d,N),q&&Wl(d,O),z;if(N===null){for(;!U.done;O++,U=h.next())U=g(d,U.value,y),U!==null&&(o=u(U,o,O),R===null?z=U:R.sibling=U,R=U);return q&&Wl(d,O),z}for(N=a(N);!U.done;O++,U=h.next())U=m(N,d,O,U.value,y),U!==null&&(t&&(X=U.alternate,X!==null&&N.delete(X.key===null?O:X.key)),o=u(U,o,O),R===null?z=U:R.sibling=U,R=U);return t&&N.forEach(function(Sl){return l(d,Sl)}),q&&Wl(d,O),z}function M(d,o,h,y){if(typeof h=="object"&&h!==null&&h.type===za&&h.key===null&&h.props.ref===void 0&&(h=h.props.children),typeof h=="object"&&h!==null){switch(h.$$typeof){case Eu:t:{for(var z=h.key;o!==null;){if(o.key===z){if(z=h.type,z===za){if(o.tag===7){e(d,o.sibling),y=n(o,h.props.children),se(y,h),y.return=d,d=y;break t}}else if(o.elementType===z||typeof z=="object"&&z!==null&&z.$$typeof===he&&Qe(z)===o.type){e(d,o.sibling),y=n(o,h.props),se(y,h),y.return=d,d=y;break t}e(d,o);break}else l(d,o);o=o.sibling}h.type===za?(y=ke(h.props.children,d.mode,y,h.key),se(y,h),y.return=d,d=y):(y=Ku(h.type,h.key,h.props,null,d.mode,y),se(y,h),y.return=d,d=y)}return i(d);case wn:t:{for(z=h.key;o!==null;){if(o.key===z)if(o.tag===4&&o.stateNode.containerInfo===h.containerInfo&&o.stateNode.implementation===h.implementation){e(d,o.sibling),y=n(o,h.children||[]),y.return=d,d=y;break t}else{e(d,o);break}else l(d,o);o=o.sibling}y=xc(h,d.mode,y),y.return=d,d=y}return i(d);case he:return h=Qe(h),M(d,o,h,y)}if(Nn(h))return E(d,o,h,y);if(bn(h)){if(z=bn(h),typeof z!="function")throw Error(p(150));return h=z.call(h),S(d,o,h,y)}if(typeof h.then=="function")return M(d,o,Cu(h),y);if(h.$$typeof===Bl)return M(d,o,Mu(d,h),y);Du(d,h)}return typeof h=="string"&&h!==""||typeof h=="number"||typeof h=="bigint"?(h=""+h,o!==null&&o.tag===6?(e(d,o.sibling),y=n(o,h),y.return=d,d=y):(e(d,o),y=Rc(h,d.mode,y),y.return=d,d=y),i(d)):e(d,o)}return function(d,o,h,y){try{kn=0;var z=M(d,o,h,y);return Ya=null,z}catch(N){if(N===un||N===Vi)throw N;var R=Jt(29,N,null,d.mode);return R.lanes=y,R.return=d,R}}}var ea=Rd(!0),xd=Rd(!1),ve=!1;function Mo(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,lanes:0,hiddenCallbacks:null},callbacks:null}}function Tf(t,l){t=t.updateQueue,l.updateQueue===t&&(l.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,callbacks:null})}function Ne(t){return{lane:t,tag:0,payload:null,callback:null,next:null}}function _e(t,l,e){var a=t.updateQueue;if(a===null)return null;if(a=a.shared,(Z&2)!==0){var n=a.pending;return n===null?l.next=l:(l.next=n.next,n.next=l),a.pending=l,l=mi(t),Nd(t,null,e),l}return Xi(t,a,l,e),mi(t)}function Rn(t,l,e){if(l=l.updateQueue,l!==null&&(l=l.shared,(e&4194048)!==0)){var a=l.lanes;a&=t.pendingLanes,e|=a,l.lanes=e,$0(t,e)}}function Bc(t,l){var e=t.updateQueue,a=t.alternate;if(a!==null&&(a=a.updateQueue,e===a)){var n=null,u=null;if(e=e.firstBaseUpdate,e!==null){do{var i={lane:e.lane,tag:e.tag,payload:e.payload,callback:null,next:null};u===null?n=u=i:u=u.next=i,e=e.next}while(e!==null);u===null?n=u=l:u=u.next=l}else n=u=l;e={baseState:a.baseState,firstBaseUpdate:n,lastBaseUpdate:u,shared:a.shared,callbacks:a.callbacks},t.updateQueue=e;return}t=e.lastBaseUpdate,t===null?e.firstBaseUpdate=l:t.next=l,e.lastBaseUpdate=l}var zf=!1;function xn(){if(zf){var t=qa;if(t!==null)throw t}}function Hn(t,l,e,a){zf=!1;var n=t.updateQueue;ve=!1;var u=n.firstBaseUpdate,i=n.lastBaseUpdate,c=n.shared.pending;if(c!==null){n.shared.pending=null;var f=c,s=f.next;f.next=null,i===null?u=s:i.next=s,i=f;var v=t.alternate;v!==null&&(v=v.updateQueue,c=v.lastBaseUpdate,c!==i&&(c===null?v.firstBaseUpdate=s:c.next=s,v.lastBaseUpdate=f))}if(u!==null){var g=n.baseState;i=0,v=s=f=null,c=u;do{var r=c.lane&-536870913,m=r!==c.lane;if(m?(L&r)===r:(a&r)===r){r!==0&&r===la&&(zf=!0),v!==null&&(v=v.next={lane:0,tag:c.tag,payload:c.payload,callback:null,next:null});t:{var E=t,S=c;r=l;var M=e;switch(S.tag){case 1:if(E=S.payload,typeof E=="function"){g=E.call(M,g,r);break t}g=E;break t;case 3:E.flags=E.flags&-65537|128;case 0:if(E=S.payload,r=typeof E=="function"?E.call(M,g,r):E,r==null)break t;g=tt({},g,r);break t;case 2:ve=!0}}r=c.callback,r!==null&&(t.flags|=64,m&&(t.flags|=8192),m=n.callbacks,m===null?n.callbacks=[r]:m.push(r))}else m={lane:r,tag:c.tag,payload:c.payload,callback:c.callback,next:null},v===null?(s=v=m,f=g):v=v.next=m,i|=r;if(c=c.next,c===null){if(c=n.shared.pending,c===null)break;m=c,c=m.next,m.next=null,n.lastBaseUpdate=m,n.shared.pending=null}}while(!0);v===null&&(f=g),n.baseState=f,n.firstBaseUpdate=s,n.lastBaseUpdate=v,u===null&&(n.shared.lanes=0),qe|=i,t.lanes=i,t.memoizedState=g}}function Hd(t,l){if(typeof t!="function")throw Error(p(191,t));t.call(l)}function Bd(t,l){var e=t.callbacks;if(e!==null)for(t.callbacks=null,t=0;t<e.length;t++)Hd(e[t],l)}var He=Ql(null),bi=Ql(0);function Rs(t,l){t=ne,nt(bi,t),nt(He,l),ne=t|l.baseLanes}function wf(){nt(bi,ne),nt(He,He.current)}function Co(){ne=bi.current,Mt(He),Mt(bi)}var Ut=Ql(null),Bt=null;function Ae(t){var l=t.alternate;nt(Ct,Ct.current&1),nt(Ut,t),Bt===null&&(l===null||He.current!==null||l.memoizedState!==null)&&(Bt=t)}function Nf(t){nt(Ct,Ct.current),nt(Ut,t),Bt===null&&(Bt=t)}function qd(t){t.tag===22?(nt(Ct,Ct.current),nt(Ut,t),Bt===null&&(Bt=t)):Oe()}function Oe(){nt(Ct,Ct.current),nt(Ut,Ut.current)}function Pt(t){Mt(Ut),Bt===t&&(Bt=null),Mt(Ct)}var Ct=Ql(0);function Wn(t,l){nt(Ut,Ut.current),nt(Ct,l)}function Do(t){Mt(Ct),Mt(Ut),Bt===t&&(Bt=null)}function pi(t){for(var l=t;l!==null;){if(l.tag===13){var e=l.memoizedState;if(e!==null&&(e=e.dehydrated,e===null||uo(e)||nr(e)))return l}else if(l.tag===19&&l.memoizedProps.revealOrder!=="independent"){if((l.flags&128)!==0)return l}else if(l.child!==null){l.child.return=l,l=l.child;continue}if(l===t)break;for(;l.sibling===null;){if(l.return===null||l.return===t)return null;l=l.return}l.sibling.return=l.return,l=l.sibling}return null}var le=0,H=null,I=null,mt=null,Si=!1,ja=!1,aa=!1,Ei=0,Fn=0,Ga=null,ag=0;function ot(){throw Error(p(321))}function Uo(t,l){if(l===null)return!1;for(var e=0;e<l.length&&e<t.length;e++)if(!il(t[e],l[e]))return!1;return!0}function Ro(t,l,e,a,n,u){return le=u,H=l,l.memoizedState=null,l.updateQueue=null,l.lanes=0,D.H=t===null||t.memoizedState===null?hm:vm,aa=!1,u=e(a,n),aa=!1,ja&&(u=jd(l,e,a,n)),Yd(t),u}function Yd(t){D.H=Ti;var l=I!==null&&I.next!==null;if(le=0,mt=I=H=null,Si=!1,Fn=0,Ga=null,l)throw Error(p(300));t===null||vt||(t=t.dependencies,t!==null&&gi(t)&&(vt=!0))}function jd(t,l,e,a){H=t;var n=0;do{if(ja&&(Ga=null),Fn=0,ja=!1,25<=n)throw Error(p(301));if(n+=1,mt=I=null,t.updateQueue!=null){var u=t.updateQueue;u.lastEffect=null,u.events=null,u.stores=null,u.memoCache!=null&&(u.memoCache.index=0)}D.H=sg,u=l(e,a)}while(ja);return u}function ng(){var t=D.H,l=t.useState()[0];return l=typeof l.then=="function"?su(l):l,t=t.useState()[0],(I!==null?I.memoizedState:null)!==t&&(H.flags|=1024),l}function xo(){var t=Ei!==0;return Ei=0,t}function Ho(t,l,e){l.updateQueue=t.updateQueue,l.flags&=-2053,t.lanes&=~e}function Bo(t){if(Si){for(t=t.memoizedState;t!==null;){var l=t.queue;l!==null&&(l.pending=null),t=t.next}Si=!1}le=0,mt=I=H=null,ja=!1,Fn=Ei=0,Ga=null}function Xt(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return mt===null?H.memoizedState=mt=t:mt=mt.next=t,mt}function dt(){if(I===null){var t=H.alternate;t=t!==null?t.memoizedState:null}else t=I.next;var l=mt===null?H.memoizedState:mt.next;if(l!==null)mt=l,I=t;else{if(t===null)throw H.alternate===null?Error(p(467)):Error(p(310));I=t,t={memoizedState:I.memoizedState,baseState:I.baseState,baseQueue:I.baseQueue,queue:I.queue,next:null},mt===null?H.memoizedState=mt=t:mt=mt.next=t}return mt}function Zi(){return{lastEffect:null,events:null,stores:null,memoCache:null}}function su(t){var l=Fn;return Fn+=1,Ga===null&&(Ga=[]),t=Ud(Ga,t,l),l=H,(mt===null?l.memoizedState:mt.next)===null&&(l=l.alternate,D.H=l===null||l.memoizedState===null?hm:vm),t}function Ki(t){if(t!==null&&typeof t=="object"){if(typeof t.then=="function")return su(t);if(t.$$typeof===jh)return;if(t.$$typeof===Bl)return Ot(t)}throw Error(p(438,String(t)))}function qo(t){var l=null,e=H.updateQueue;if(e!==null&&(l=e.memoCache),l==null){var a=H.alternate;a!==null&&(a=a.updateQueue,a!==null&&(a=a.memoCache,a!=null&&(l={data:a.data.map(function(n){return n.slice()}),index:0})))}if(l==null&&(l={data:[],index:0}),e===null&&(e=Zi(),H.updateQueue=e),e.memoCache=l,e=l.data[l.index],e===void 0)for(e=l.data[l.index]=Array(t),a=0;a<t;a++)e[a]=Yh;return l.index++,e}function ee(t,l){return typeof l=="function"?l(t):l}function Wu(t){var l=dt();return Yo(l,I,t)}function Yo(t,l,e){var a=t.queue;if(a===null)throw Error(p(311));a.lastRenderedReducer=e;var n=t.baseQueue,u=a.pending;if(u!==null){if(n!==null){var i=n.next;n.next=u.next,u.next=i}l.baseQueue=n=u,a.pending=null}if(u=t.baseState,n===null)t.memoizedState=u;else{l=n.next;var c=i=null,f=null,s=l,v=!1;do{var g=s.lane&-536870913;if(g!==s.lane?(L&g)===g:(le&g)===g){var r=s.revertLane;if(r===0)f!==null&&(f=f.next={lane:0,revertLane:0,gesture:null,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null}),g===la&&(v=!0);else if((le&r)===r){s=s.next,r===la&&(v=!0);continue}else g={lane:0,revertLane:s.revertLane,gesture:null,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null},f===null?(c=f=g,i=u):f=f.next=g,H.lanes|=r,qe|=r;g=s.action,aa&&e(u,g),u=s.hasEagerState?s.eagerState:e(u,g)}else r={lane:g,revertLane:s.revertLane,gesture:s.gesture,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null},f===null?(c=f=r,i=u):f=f.next=r,H.lanes|=g,qe|=g;s=s.next}while(s!==null&&s!==l);if(f===null?i=u:f.next=c,!il(u,t.memoizedState)&&(vt=!0,v&&(e=qa,e!==null)))throw e;t.memoizedState=u,t.baseState=i,t.baseQueue=f,a.lastRenderedState=u}return n===null&&(a.lanes=0),[t.memoizedState,a.dispatch]}function qc(t){var l=dt(),e=l.queue;if(e===null)throw Error(p(311));e.lastRenderedReducer=t;var a=e.dispatch,n=e.pending,u=l.memoizedState;if(n!==null){e.pending=null;var i=n=n.next;do u=t(u,i.action),i=i.next;while(i!==n);il(u,l.memoizedState)||(vt=!0),l.memoizedState=u,l.baseQueue===null&&(l.baseState=u),e.lastRenderedState=u}return[u,a]}function Gd(t,l,e){var a=H,n=dt(),u=q;if(u){if(e===void 0)throw Error(p(407));e=e()}else e=l();var i=!il((I||n).memoizedState,e);if(i&&(n.memoizedState=e,vt=!0),n=n.queue,jo(Qd.bind(null,a,n,t),[t]),t=n.getSnapshot!==l||i||mt!==null&&(mt.memoizedState.tag&1)!==0,Ja(t?9:8,{destroy:void 0},Xd.bind(null,a,n,e,l),null),t){if(a.flags|=2048,P===null)throw Error(p(349));u||(le&127)!==0||Ld(a,l,e)}return e}function Ld(t,l,e){t.flags|=16384,t={getSnapshot:l,value:e},l=H.updateQueue,l===null?(l=Zi(),H.updateQueue=l,l.stores=[t]):(e=l.stores,e===null?l.stores=[t]:e.push(t))}function Xd(t,l,e,a){l.value=e,l.getSnapshot=a,Vd(l)&&Zd(t)}function Qd(t,l,e){return e(function(){Vd(l)&&Zd(t)})}function Vd(t){var l=t.getSnapshot;t=t.value;try{var e=l();return!il(t,e)}catch{return!0}}function Zd(t){var l=oa(t,2);l!==null&&kt(l,t,2)}function _f(t){var l=Xt();if(typeof t=="function"){var e=t;if(t=e(),aa){ye(!0);try{e()}finally{ye(!1)}}}return l.memoizedState=l.baseState=t,l.queue={pending:null,lanes:0,dispatch:null,lastRenderedReducer:ee,lastRenderedState:t},l}function Kd(t,l,e,a){return t.baseState=e,Yo(t,I,typeof a=="function"?a:ee)}function ug(t,l,e,a,n){if(ki(t))throw Error(p(485));if(t=l.action,t!==null){var u={payload:n,action:t,next:null,isTransition:!0,status:"pending",value:null,reason:null,listeners:[],then:function(i){u.listeners.push(i)}};D.T!==null?e(!0):u.isTransition=!1,a(u),e=l.pending,e===null?(u.next=l.pending=u,Jd(l,u)):(u.next=e.next,l.pending=e.next=u)}}function Jd(t,l){var e=l.action,a=l.payload,n=t.state;if(l.isTransition){var u=D.T,i={};i.types=u!==null?u.types:null,D.T=i;try{var c=e(n,a),f=D.S;f!==null&&f(i,c),xs(t,l,c)}catch(s){Af(t,l,s)}finally{u!==null&&i.types!==null&&(u.types=i.types),D.T=u}}else try{u=e(n,a),xs(t,l,u)}catch(s){Af(t,l,s)}}function xs(t,l,e){e!==null&&typeof e=="object"&&typeof e.then=="function"?e.then(function(a){Hs(t,l,a)},function(a){return Af(t,l,a)}):Hs(t,l,e)}function Hs(t,l,e){l.status="fulfilled",l.value=e,kd(l),t.state=e,l=t.pending,l!==null&&(e=l.next,e===l?t.pending=null:(e=e.next,l.next=e,Jd(t,e)))}function Af(t,l,e){var a=t.pending;if(t.pending=null,a!==null){a=a.next;do l.status="rejected",l.reason=e,kd(l),l=l.next;while(l!==a)}t.action=null}function kd(t){t=t.listeners;for(var l=0;l<t.length;l++)(0,t[l])()}function Wd(t,l){return l}function Bs(t,l){if(q){var e=P.formState;if(e!==null){t:{var a=H;if(q){if(at){l:{for(var n=at,u=gl;n.nodeType!==8;){if(!u){n=null;break l}if(n=yl(n.nextSibling),n===null){n=null;break l}}u=n.data,n=u==="F!"||u==="F"?n:null}if(n){at=yl(n.nextSibling),a=n.data==="F!";break t}}xe(a)}a=!1}a&&(l=e[0])}}return e=Xt(),e.memoizedState=e.baseState=l,a={pending:null,lanes:0,dispatch:null,lastRenderedReducer:Wd,lastRenderedState:l},e.queue=a,e=sm.bind(null,H,a),a.dispatch=e,a=_f(!1),u=Qo.bind(null,H,!1,a.queue),a=Xt(),n={state:l,dispatch:null,action:t,pending:null},a.queue=n,e=ug.bind(null,H,n,u,e),n.dispatch=e,a.memoizedState=t,[l,e,!1]}function qs(t){var l=dt();return Fd(l,I,t)}function Fd(t,l,e){if(l=Yo(t,l,Wd)[0],t=Wu(ee)[0],typeof l=="object"&&l!==null&&typeof l.then=="function")try{var a=su(l)}catch(i){throw i===un?Vi:i}else a=l;l=dt();var n=l.queue,u=n.dispatch;return e!==l.memoizedState&&(H.flags|=2048,Ja(9,{destroy:void 0},ig.bind(null,n,e),null)),[a,u,t]}function ig(t,l){t.action=l}function Ys(t){var l=dt(),e=I;if(e!==null)return Fd(l,e,t);dt(),l=l.memoizedState,e=dt();var a=e.queue.dispatch;return e.memoizedState=t,[l,a,!1]}function Ja(t,l,e,a){return t={tag:t,create:e,deps:a,inst:l,next:null},l=H.updateQueue,l===null&&(l=Zi(),H.updateQueue=l),e=l.lastEffect,e===null?l.lastEffect=t.next=t:(a=e.next,e.next=t,t.next=a,l.lastEffect=t),t}function $d(){return dt().memoizedState}function Fu(t,l,e,a){var n=Xt();H.flags|=t,n.memoizedState=Ja(1|l,{destroy:void 0},e,a===void 0?null:a)}function Ji(t,l,e,a){var n=dt();a=a===void 0?null:a;var u=n.memoizedState.inst;I!==null&&a!==null&&Uo(a,I.memoizedState.deps)?n.memoizedState=Ja(l,u,e,a):(H.flags|=t,n.memoizedState=Ja(1|l,u,e,a))}function js(t,l){Fu(8390656,8,t,l)}function jo(t,l){Ji(2048,8,t,l)}function cg(t){H.flags|=4;var l=H.updateQueue;if(l===null)l=Zi(),H.updateQueue=l,l.events=[t];else{var e=l.events;e===null?l.events=[t]:e.push(t)}}function Id(t){var l=dt().memoizedState;return cg({ref:l,nextImpl:t}),function(){if((Z&2)!==0)throw Error(p(440));return l.impl.apply(void 0,arguments)}}function Pd(t,l){return Ji(4,2,t,l)}function tm(t,l){return Ji(4,4,t,l)}function lm(t,l){if(typeof l=="function"){t=t();var e=l(t);return function(){typeof e=="function"?e():l(null)}}if(l!=null)return t=t(),l.current=t,function(){l.current=null}}function em(t,l,e){e=e!=null?e.concat([t]):null,Ji(4,4,lm.bind(null,l,t),e)}function Go(){}function am(t,l){var e=dt();l=l===void 0?null:l;var a=e.memoizedState;return l!==null&&Uo(l,a[1])?a[0]:(e.memoizedState=[t,l],t)}function nm(t,l){var e=dt();l=l===void 0?null:l;var a=e.memoizedState;if(l!==null&&Uo(l,a[1]))return a[0];if(a=t(),aa){ye(!0);try{t()}finally{ye(!1)}}return e.memoizedState=[a,l],a}function Lo(t,l,e){return e===void 0||(le&1073741824)!==0&&(L&261930)===0?t.memoizedState=l:(t.memoizedState=e,t=Fm(),H.lanes|=t,qe|=t,e)}function um(t,l,e,a){return il(e,l)?e:He.current!==null?(t=Lo(t,e,a),il(t,l)||(vt=!0),t):(le&106)===0||(le&1073741824)!==0&&(L&261930)===0?(vt=!0,t.memoizedState=e):(t=Fm(),H.lanes|=t,qe|=t,l)}function im(t,l,e,a,n){var u=K.p;K.p=u!==0&&8>u?u:8;var i=D.T,c={};c.types=i!==null?i.types:null,D.T=c,Qo(t,!1,l,e);try{var f=n(),s=D.S;if(s!==null&&s(c,f),f!==null&&typeof f=="object"&&typeof f.then=="function"){var v=eg(f,a);Bn(t,l,v,ul(t))}else Bn(t,l,a,ul(t))}catch(g){Bn(t,l,{then:function(){},status:"rejected",reason:g},ul())}finally{K.p=u,i!==null&&c.types!==null&&(i.types=c.types),D.T=i}}function fg(){}function Of(t,l,e,a){if(t.tag!==5)throw Error(p(476));var n=cm(t).queue;im(t,n,l,Je,e===null?fg:function(){return fm(t),e(a)})}function cm(t){var l=t.memoizedState;if(l!==null)return l;l={memoizedState:Je,baseState:Je,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:ee,lastRenderedState:Je},next:null};var e={};return l.next={memoizedState:e,baseState:e,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:ee,lastRenderedState:e},next:null},t.memoizedState=l,t=t.alternate,t!==null&&(t.memoizedState=l),l}function fm(t){var l=cm(t);l.next===null&&(l=t.alternate.memoizedState),Bn(t,l.next.queue,{},ul())}function Xo(){return Ot(tn)}function om(){return dt().memoizedState}function rm(){return dt().memoizedState}function og(t){for(var l=t.return;l!==null;){switch(l.tag){case 24:case 3:var e=ul();t=Ne(e);var a=_e(l,t,e);a!==null&&(kt(a,l,e),Rn(a,l,e)),l={cache:_o()},t.payload=l;return}l=l.return}}function rg(t,l,e){var a=ul();e={lane:a,revertLane:0,gesture:null,action:e,hasEagerState:!1,eagerState:null,next:null},ki(t)?dm(l,e):(e=zo(t,l,e,a),e!==null&&(kt(e,t,a),mm(e,l,a)))}function sm(t,l,e){var a=ul();Bn(t,l,e,a)}function Bn(t,l,e,a){var n={lane:a,revertLane:0,gesture:null,action:e,hasEagerState:!1,eagerState:null,next:null};if(ki(t))dm(l,n);else{var u=t.alternate;if(t.lanes===0&&(u===null||u.lanes===0)&&(u=l.lastRenderedReducer,u!==null))try{var i=l.lastRenderedState,c=u(i,e);if(n.hasEagerState=!0,n.eagerState=c,il(c,i))return Xi(t,l,n,0),P===null&&Li(),!1}catch{}if(e=zo(t,l,n,a),e!==null)return kt(e,t,a),mm(e,l,a),!0}return!1}function Qo(t,l,e,a){if(a={lane:2,revertLane:tr(),gesture:null,action:a,hasEagerState:!1,eagerState:null,next:null},ki(t)){if(l)throw Error(p(479))}else l=zo(t,e,a,2),l!==null&&kt(l,t,2)}function ki(t){var l=t.alternate;return t===H||l!==null&&l===H}function dm(t,l){ja=Si=!0;var e=t.pending;e===null?l.next=l:(l.next=e.next,e.next=l),t.pending=l}function mm(t,l,e){if((e&4194048)!==0){var a=l.lanes;a&=t.pendingLanes,e|=a,l.lanes=e,$0(t,e)}}var Ti={readContext:Ot,use:Ki,useCallback:ot,useContext:ot,useEffect:ot,useImperativeHandle:ot,useLayoutEffect:ot,useInsertionEffect:ot,useMemo:ot,useReducer:ot,useRef:ot,useState:ot,useDebugValue:ot,useDeferredValue:ot,useTransition:ot,useSyncExternalStore:ot,useId:ot,useHostTransitionStatus:ot,useFormState:ot,useActionState:ot,useOptimistic:ot,useMemoCache:ot,useCacheRefresh:ot,useEffectEvent:ot},hm={readContext:Ot,use:Ki,useCallback:function(t,l){return Xt().memoizedState=[t,l===void 0?null:l],t},useContext:Ot,useEffect:js,useImperativeHandle:function(t,l,e){e=e!=null?e.concat([t]):null,Fu(4194308,4,lm.bind(null,l,t),e)},useLayoutEffect:function(t,l){return Fu(4194308,4,t,l)},useInsertionEffect:function(t,l){Fu(4,2,t,l)},useMemo:function(t,l){var e=Xt();l=l===void 0?null:l;var a=t();if(aa){ye(!0);try{t()}finally{ye(!1)}}return e.memoizedState=[a,l],a},useReducer:function(t,l,e){var a=Xt();if(e!==void 0){var n=e(l);if(aa){ye(!0);try{e(l)}finally{ye(!1)}}}else n=l;return a.memoizedState=a.baseState=n,t={pending:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:n},a.queue=t,t=t.dispatch=rg.bind(null,H,t),[a.memoizedState,t]},useRef:function(t){var l=Xt();return t={current:t},l.memoizedState=t},useState:function(t){t=_f(t);var l=t.queue,e=sm.bind(null,H,l);return l.dispatch=e,[t.memoizedState,e]},useDebugValue:Go,useDeferredValue:function(t,l){var e=Xt();return Lo(e,t,l)},useTransition:function(){var t=_f(!1);return t=im.bind(null,H,t.queue,!0,!1),Xt().memoizedState=t,[!1,t]},useSyncExternalStore:function(t,l,e){var a=H,n=Xt();if(q){if(e===void 0)throw Error(p(407));e=e()}else{if(e=l(),P===null)throw Error(p(349));(L&127)!==0||Ld(a,l,e)}n.memoizedState=e;var u={value:e,getSnapshot:l};return n.queue=u,js(Qd.bind(null,a,u,t),[t]),a.flags|=2048,Ja(9,{destroy:void 0},Xd.bind(null,a,u,e,l),null),e},useId:function(){var t=Xt(),l=P.identifierPrefix;if(q){var e=jl,a=Yl;e=(a&~(1<<32-nl(a)-1)).toString(32)+e,l="_"+l+"R_"+e,e=Ei++,0<e&&(l+="H"+e.toString(32)),l+="_"}else e=ag++,l="_"+l+"r_"+e.toString(32)+"_";return t.memoizedState=l},useHostTransitionStatus:Xo,useFormState:Bs,useActionState:Bs,useOptimistic:function(t){var l=Xt();l.memoizedState=l.baseState=t;var e={pending:null,lanes:0,dispatch:null,lastRenderedReducer:null,lastRenderedState:null};return l.queue=e,l=Qo.bind(null,H,!0,e),e.dispatch=l,[t,l]},useMemoCache:qo,useCacheRefresh:function(){return Xt().memoizedState=og.bind(null,H)},useEffectEvent:function(t){var l=Xt(),e={impl:t};return l.memoizedState=e,function(){if((Z&2)!==0)throw Error(p(440));return e.impl.apply(void 0,arguments)}}},vm={readContext:Ot,use:Ki,useCallback:am,useContext:Ot,useEffect:jo,useImperativeHandle:em,useInsertionEffect:Pd,useLayoutEffect:tm,useMemo:nm,useReducer:Wu,useRef:$d,useState:function(){return Wu(ee)},useDebugValue:Go,useDeferredValue:function(t,l){var e=dt();return um(e,I.memoizedState,t,l)},useTransition:function(){var t=Wu(ee)[0],l=dt().memoizedState;return[typeof t=="boolean"?t:su(t),l]},useSyncExternalStore:Gd,useId:om,useHostTransitionStatus:Xo,useFormState:qs,useActionState:qs,useOptimistic:function(t,l){var e=dt();return Kd(e,I,t,l)},useMemoCache:qo,useCacheRefresh:rm,useEffectEvent:Id},sg={readContext:Ot,use:Ki,useCallback:am,useContext:Ot,useEffect:jo,useImperativeHandle:em,useInsertionEffect:Pd,useLayoutEffect:tm,useMemo:nm,useReducer:qc,useRef:$d,useState:function(){return qc(ee)},useDebugValue:Go,useDeferredValue:function(t,l){var e=dt();return I===null?Lo(e,t,l):um(e,I.memoizedState,t,l)},useTransition:function(){var t=qc(ee)[0],l=dt().memoizedState;return[typeof t=="boolean"?t:su(t),l]},useSyncExternalStore:Gd,useId:om,useHostTransitionStatus:Xo,useFormState:Ys,useActionState:Ys,useOptimistic:function(t,l){var e=dt();return I!==null?Kd(e,I,t,l):(e.baseState=t,[t,e.queue.dispatch])},useMemoCache:qo,useCacheRefresh:rm,useEffectEvent:Id};function Yc(t,l,e,a){l=t.memoizedState,e=e(a,l),e=e==null?l:tt({},l,e),t.memoizedState=e,t.lanes===0&&(t.updateQueue.baseState=e)}var Mf={enqueueSetState:function(t,l,e){t=t._reactInternals;var a=ul(),n=Ne(a);n.payload=l,e!=null&&(n.callback=e),l=_e(t,n,a),l!==null&&(kt(l,t,a),Rn(l,t,a))},enqueueReplaceState:function(t,l,e){t=t._reactInternals;var a=ul(),n=Ne(a);n.tag=1,n.payload=l,e!=null&&(n.callback=e),l=_e(t,n,a),l!==null&&(kt(l,t,a),Rn(l,t,a))},enqueueForceUpdate:function(t,l){t=t._reactInternals;var e=ul(),a=Ne(e);a.tag=2,l!=null&&(a.callback=l),l=_e(t,a,e),l!==null&&(kt(l,t,e),Rn(l,t,e))}};function Gs(t,l,e,a,n,u,i){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(a,u,i):l.prototype&&l.prototype.isPureReactComponent?!Zn(e,a)||!Zn(n,u):!0}function Ls(t,l,e,a){t=l.state,typeof l.componentWillReceiveProps=="function"&&l.componentWillReceiveProps(e,a),typeof l.UNSAFE_componentWillReceiveProps=="function"&&l.UNSAFE_componentWillReceiveProps(e,a),l.state!==t&&Mf.enqueueReplaceState(l,l.state,null)}function na(t,l){var e=l;if("ref"in l){e={};for(var a in l)a!=="ref"&&(e[a]=l[a])}if(t=t.defaultProps){e===l&&(e=tt({},e));for(var n in t)e[n]===void 0&&(e[n]=t[n])}return e}function gm(t){di(t)}function ym(t){console.error(t)}function bm(t){di(t)}function zi(t,l){try{var e=t.onUncaughtError;e(l.value,{componentStack:l.stack})}catch(a){setTimeout(function(){throw a})}}function Xs(t,l,e){try{var a=t.onCaughtError;a(e.value,{componentStack:e.stack,errorBoundary:l.tag===1?l.stateNode:null})}catch(n){setTimeout(function(){throw n})}}function Cf(t,l,e){return e=Ne(e),e.tag=3,e.payload={element:null},e.callback=function(){zi(t,l)},e}function pm(t){return t=Ne(t),t.tag=3,t}function Sm(t,l,e,a){var n=e.type.getDerivedStateFromError;if(typeof n=="function"){var u=a.value;t.payload=function(){return n(u)},t.callback=function(){Xs(l,e,a)}}var i=e.stateNode;i!==null&&typeof i.componentDidCatch=="function"&&(t.callback=function(){Xs(l,e,a),typeof n!="function"&&(Me===null?Me=new Set([this]):Me.add(this));var c=a.stack;this.componentDidCatch(a.value,{componentStack:c!==null?c:""})})}function dg(t,l,e,a,n){if(e.flags|=32768,a!==null&&typeof a=="object"&&typeof a.then=="function"){if(l=e.alternate,l!==null&&Pe(l,e,n,!0),e=Ut.current,e!==null){switch(e.tag){case 31:case 13:case 19:return Bt===null?Di():e.alternate===null&&rt===0&&(rt=3),e.flags&=-257,e.flags|=65536,e.lanes=n,a===yi?e.flags|=16384:(l=e.updateQueue,l===null?e.updateQueue=new Set([a]):l.add(a),Zc(t,a,n)),!1;case 22:return e.flags|=65536,a===yi?e.flags|=16384:(l=e.updateQueue,l===null?(l={transitions:null,markerInstances:null,retryQueue:new Set([a])},e.updateQueue=l):(e=l.retryQueue,e===null?l.retryQueue=new Set([a]):e.add(a)),Zc(t,a,n)),!1}throw Error(p(435,e.tag))}return Zc(t,a,n),Di(),!1}if(q)return l=Ut.current,l!==null?((l.flags&65536)===0&&(l.flags|=256),l.flags|=65536,l.lanes=n,a!==bf&&(t=Error(p(422),{cause:a}),Jn(vl(t,e)))):(a!==bf&&(l=Error(p(423),{cause:a}),Jn(vl(l,e))),t=t.current.alternate,t.flags|=65536,n&=-n,t.lanes|=n,a=vl(a,e),n=Cf(t.stateNode,a,n),Bc(t,n),rt!==4&&(rt=2)),!1;var u=Error(p(520),{cause:a});if(u=vl(u,e),Gn===null?Gn=[u]:Gn.push(u),rt!==4&&(rt=2),l===null)return!0;a=vl(a,e),e=l;do{switch(e.tag){case 3:return e.flags|=65536,t=n&-n,e.lanes|=t,t=Cf(e.stateNode,a,t),Bc(e,t),!1;case 1:if(l=e.type,u=e.stateNode,(e.flags&128)===0&&(typeof l.getDerivedStateFromError=="function"||u!==null&&typeof u.componentDidCatch=="function"&&(Me===null||!Me.has(u))))return e.flags|=65536,n&=-n,e.lanes|=n,n=pm(n),Sm(n,t,e,a),Bc(e,n),!1;break;case 22:if(e.memoizedState!==null)return e.flags|=65536,!1}e=e.return}while(e!==null);return!1}var Vo=Error(p(461)),vt=!1;function yt(t,l,e,a){l.child=t===null?xd(l,null,e,a):ea(l,t.child,e,a)}function Qs(t,l,e,a,n){e=e.render;var u=l.ref;if("ref"in a){var i={};for(var c in a)c!=="ref"&&(i[c]=a[c])}else i=a;return ta(l),a=Ro(t,l,e,i,u,n),c=xo(),t!==null&&!vt?(Ho(t,l,n),ae(t,l,n)):(q&&c&&Qi(l),l.flags|=1,yt(t,l,a,n),l.child)}function Vs(t,l,e,a,n){if(t===null){var u=e.type;return typeof u=="function"&&!wo(u)&&u.defaultProps===void 0&&e.compare===null?(l.tag=15,l.type=u,Em(t,l,u,a,n)):(t=Ku(e.type,null,a,l,l.mode,n),t.ref=l.ref,t.return=l,l.child=t)}if(u=t.child,!Ko(t,n)){var i=u.memoizedProps;if(e=e.compare,e=e!==null?e:Zn,e(i,a)&&t.ref===l.ref)return ae(t,l,n)}return l.flags|=1,t=$l(u,a),t.ref=l.ref,t.return=l,l.child=t}function Em(t,l,e,a,n){if(t!==null){var u=t.memoizedProps;if(Zn(u,a)&&t.ref===l.ref)if(vt=!1,l.pendingProps=a=u,Ko(t,n))(t.flags&131072)!==0&&(vt=!0);else return l.lanes=t.lanes,ae(t,l,n)}return Df(t,l,e,a,n)}function Tm(t,l,e,a){var n=a.children,u=t!==null?t.memoizedState:null;if(t===null&&l.stateNode===null&&(l.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),a.mode==="hidden"){if((l.flags&128)!==0){if(u=u!==null?u.baseLanes|e:e,t!==null){for(a=l.child=t.child,n=0;a!==null;)n=n|a.lanes|a.childLanes,a=a.sibling;a=n&~u}else a=0,l.child=null;return Zs(t,l,u,e,a)}if((e&536870912)!==0)l.memoizedState={baseLanes:0,cachePool:null},t!==null&&ku(l,u!==null?u.cachePool:null),u!==null?Rs(l,u):wf(),qd(l);else return a=l.lanes=536870912,Zs(t,l,u!==null?u.baseLanes|e:e,e,a)}else u!==null?(ku(l,u.cachePool),Rs(l,u),Oe(),l.memoizedState=null):(t!==null&&ku(l,null),wf(),Oe());return yt(t,l,n,e),l.child}function qn(t,l){return t!==null&&t.tag===22||l.stateNode!==null||(l.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),l.sibling}function Zs(t,l,e,a,n){var u=Ao();return u=u===null?null:{parent:ht._currentValue,pool:u},l.memoizedState={baseLanes:e,cachePool:u},t!==null&&ku(l,null),wf(),qd(l),t!==null&&Pe(t,l,a,!0),l.childLanes=n,null}function $u(t,l){return l=Wi({mode:l.mode,children:l.children},t.mode),l.ref=t.ref,t.child=l,l.return=t,l}function Ks(t,l,e){return ea(l,t.child,null,e),t=$u(l,l.pendingProps),t.flags|=2,Pt(l),l.memoizedState=null,t}function mg(t,l,e){var a=l.pendingProps,n=(l.flags&128)!==0;if(l.flags&=-129,t===null){if(q){if(a.mode==="hidden")return t=$u(l,a),l.lanes=536870912,t.memoizedState={baseLanes:0,cachePool:null},qn(null,t);if(Nf(l),(t=at)?(t=T1(t,gl),t=t!==null&&t.data==="&"?t:null,t!==null&&(l.memoizedState={dehydrated:t,treeContext:Re!==null?{id:Yl,overflow:jl}:null,retryLane:536870912,hydrationErrors:null},e=Ad(t),e.return=l,l.child=e,wt=l,at=null)):t=null,t===null)throw xe(l);return l.lanes=536870912,null}return $u(l,a)}var u=t.memoizedState;if(u!==null){var i=u.dehydrated;if(Nf(l),n)if(l.flags&256)l.flags&=-257,l=Ks(t,l,e);else if(l.memoizedState!==null)l.child=t.child,l.flags|=128,l=null;else throw Error(p(558));else if(vt||Pe(t,l,e,!1),n=(e&t.childLanes)!==0,vt||n){if(He.current===null){if(a=P,a!==null&&(i=I0(a,e),i!==0&&i!==u.retryLane))throw u.retryLane=i,oa(t,i),kt(a,t,i),Vo;Di()}l=Ks(t,l,e)}else t=u.treeContext,at=yl(i.nextSibling),wt=l,q=!0,we=null,gl=!1,t!==null&&Md(l,t),l=$u(l,a),l.flags|=134221824;return l}return t=$l(t.child,{mode:a.mode,children:a.children}),t.ref=l.ref,l.child=t,t.return=l,t}function pa(t,l){var e=l.ref;if(e===null)t!==null&&t.ref!==null&&(l.flags|=4194816);else{if(typeof e!="function"&&typeof e!="object")throw Error(p(284));(t===null||t.ref!==e)&&(l.flags|=4194816)}}function Df(t,l,e,a,n){return ta(l),e=Ro(t,l,e,a,void 0,n),a=xo(),t!==null&&!vt?(Ho(t,l,n),ae(t,l,n)):(q&&a&&Qi(l),l.flags|=1,yt(t,l,e,n),l.child)}function Js(t,l,e,a,n,u){return ta(l),l.updateQueue=null,e=jd(l,a,e,n),Yd(t),a=xo(),t!==null&&!vt?(Ho(t,l,u),ae(t,l,u)):(q&&a&&Qi(l),l.flags|=1,yt(t,l,e,u),l.child)}function ks(t,l,e,a,n){if(ta(l),l.stateNode===null){var u=Ca,i=e.contextType;typeof i=="object"&&i!==null&&(u=Ot(i)),u=new e(a,u),l.memoizedState=u.state!==null&&u.state!==void 0?u.state:null,u.updater=Mf,l.stateNode=u,u._reactInternals=l,u=l.stateNode,u.props=a,u.state=l.memoizedState,u.refs={},Mo(l),i=e.contextType,u.context=typeof i=="object"&&i!==null?Ot(i):Ca,u.state=l.memoizedState,i=e.getDerivedStateFromProps,typeof i=="function"&&(Yc(l,e,i,a),u.state=l.memoizedState),typeof e.getDerivedStateFromProps=="function"||typeof u.getSnapshotBeforeUpdate=="function"||typeof u.UNSAFE_componentWillMount!="function"&&typeof u.componentWillMount!="function"||(i=u.state,typeof u.componentWillMount=="function"&&u.componentWillMount(),typeof u.UNSAFE_componentWillMount=="function"&&u.UNSAFE_componentWillMount(),i!==u.state&&Mf.enqueueReplaceState(u,u.state,null),Hn(l,a,u,n),xn(),u.state=l.memoizedState),typeof u.componentDidMount=="function"&&(l.flags|=4194308),a=!0}else if(t===null){u=l.stateNode;var c=l.memoizedProps,f=na(e,c);u.props=f;var s=u.context,v=e.contextType;i=Ca,typeof v=="object"&&v!==null&&(i=Ot(v));var g=e.getDerivedStateFromProps;v=typeof g=="function"||typeof u.getSnapshotBeforeUpdate=="function",c=l.pendingProps!==c,v||typeof u.UNSAFE_componentWillReceiveProps!="function"&&typeof u.componentWillReceiveProps!="function"||(c||s!==i)&&Ls(l,u,a,i),ve=!1;var r=l.memoizedState;u.state=r,Hn(l,a,u,n),xn(),s=l.memoizedState,c||r!==s||ve?(typeof g=="function"&&(Yc(l,e,g,a),s=l.memoizedState),(f=ve||Gs(l,e,f,a,r,s,i))?(v||typeof u.UNSAFE_componentWillMount!="function"&&typeof u.componentWillMount!="function"||(typeof u.componentWillMount=="function"&&u.componentWillMount(),typeof u.UNSAFE_componentWillMount=="function"&&u.UNSAFE_componentWillMount()),typeof u.componentDidMount=="function"&&(l.flags|=4194308)):(typeof u.componentDidMount=="function"&&(l.flags|=4194308),l.memoizedProps=a,l.memoizedState=s),u.props=a,u.state=s,u.context=i,a=f):(typeof u.componentDidMount=="function"&&(l.flags|=4194308),a=!1)}else{u=l.stateNode,Tf(t,l),i=l.memoizedProps,v=na(e,i),u.props=v,g=l.pendingProps,r=u.context,s=e.contextType,f=Ca,typeof s=="object"&&s!==null&&(f=Ot(s)),c=e.getDerivedStateFromProps,(s=typeof c=="function"||typeof u.getSnapshotBeforeUpdate=="function")||typeof u.UNSAFE_componentWillReceiveProps!="function"&&typeof u.componentWillReceiveProps!="function"||(i!==g||r!==f)&&Ls(l,u,a,f),ve=!1,r=l.memoizedState,u.state=r,Hn(l,a,u,n),xn();var m=l.memoizedState;i!==g||r!==m||ve||t!==null&&t.dependencies!==null&&gi(t.dependencies)?(typeof c=="function"&&(Yc(l,e,c,a),m=l.memoizedState),(v=ve||Gs(l,e,v,a,r,m,f)||t!==null&&t.dependencies!==null&&gi(t.dependencies))?(s||typeof u.UNSAFE_componentWillUpdate!="function"&&typeof u.componentWillUpdate!="function"||(typeof u.componentWillUpdate=="function"&&u.componentWillUpdate(a,m,f),typeof u.UNSAFE_componentWillUpdate=="function"&&u.UNSAFE_componentWillUpdate(a,m,f)),typeof u.componentDidUpdate=="function"&&(l.flags|=4),typeof u.getSnapshotBeforeUpdate=="function"&&(l.flags|=1024)):(typeof u.componentDidUpdate!="function"||i===t.memoizedProps&&r===t.memoizedState||(l.flags|=4),typeof u.getSnapshotBeforeUpdate!="function"||i===t.memoizedProps&&r===t.memoizedState||(l.flags|=1024),l.memoizedProps=a,l.memoizedState=m),u.props=a,u.state=m,u.context=f,a=v):(typeof u.componentDidUpdate!="function"||i===t.memoizedProps&&r===t.memoizedState||(l.flags|=4),typeof u.getSnapshotBeforeUpdate!="function"||i===t.memoizedProps&&r===t.memoizedState||(l.flags|=1024),a=!1)}return u=a,pa(t,l),a=(l.flags&128)!==0,u||a?(u=l.stateNode,e=a&&typeof e.getDerivedStateFromError!="function"?null:u.render(),l.flags|=1,t!==null&&a?(l.child=ea(l,t.child,null,n),l.child=ea(l,null,e,n)):yt(t,l,e,n),l.memoizedState=u.state,t=l.child):t=ae(t,l,n),t}function Ws(t,l,e,a){return Ie(),l.flags|=256,yt(t,l,e,a),l.child}var Uf={dehydrated:null,treeContext:null,retryLane:0,hydrationErrors:null};function Rf(t){return{baseLanes:t,cachePool:Dd()}}function xf(t,l,e){return t=t!==null?t.childLanes&~e:0,l&&(t|=ll),t}function zm(t,l,e){var a=l.pendingProps,n=!1,u=(l.flags&128)!==0,i;if((i=u)||(i=t!==null&&t.memoizedState===null?!1:(Ct.current&2)!==0),i&&(n=!0,l.flags&=-129),i=(l.flags&32)!==0,l.flags&=-33,t===null){if(q){if(n?Ae(l):Oe(),(t=at)?(t=T1(t,gl),t=t!==null&&t.data!=="&"?t:null,t!==null&&(l.memoizedState={dehydrated:t,treeContext:Re!==null?{id:Yl,overflow:jl}:null,retryLane:536870912,hydrationErrors:null},e=Ad(t),e.return=l,l.child=e,wt=l,at=null)):t=null,t===null)throw xe(l);return nr(t)?l.lanes=32:l.lanes=536870912,null}return u=a.children,a=a.fallback,n?(Oe(),n=l.mode,u=Wi({mode:"hidden",children:u},n),a=ke(a,n,e,null),u.return=l,a.return=l,u.sibling=a,l.child=u,a=l.child,a.memoizedState=Rf(e),a.childLanes=xf(t,i,e),l.memoizedState=Uf,qn(null,a)):(Ae(l),Zo(l,u))}var c=t.memoizedState;if(c!==null){var f=c.dehydrated;if(f!==null)return hg(t,l,u,i,a,f,c,e)}return n?(Oe(),n=a.fallback,u=l.mode,c=t.child,f=c.sibling,a=$l(c,{mode:"hidden",children:a.children}),a.subtreeFlags=c.subtreeFlags&1206910976,f!==null?n=$l(f,n):(n=ke(n,u,e,null),n.flags|=2),n.return=l,a.return=l,a.sibling=n,l.child=a,qn(null,a),a=l.child,n=t.child.memoizedState,n===null?n=Rf(e):(u=n.cachePool,u!==null?(c=ht._currentValue,u=u.parent!==c?{parent:c,pool:c}:u):u=Dd(),n={baseLanes:n.baseLanes|e,cachePool:u}),a.memoizedState=n,a.childLanes=xf(t,i,e),l.memoizedState=Uf,qn(t.child,a)):(Ae(l),e=t.child,t=e.sibling,e=$l(e,{mode:"visible",children:a.children}),e.return=l,e.sibling=null,t!==null&&(i=l.deletions,i===null?(l.deletions=[t],l.flags|=16):i.push(t)),l.child=e,l.memoizedState=null,e)}function Zo(t,l){return l=Wi({mode:"visible",children:l},t.mode),l.return=t,t.child=l}function Wi(t,l){return t=Jt(22,t,null,l),t.lanes=0,t}function Uu(t,l,e){return ea(l,t.child,null,e),t=Zo(l,l.pendingProps.children),t.flags|=2,l.memoizedState=null,t}function hg(t,l,e,a,n,u,i,c){if(e)return l.flags&256?(Ae(l),l.flags&=-257,Uu(t,l,c)):l.memoizedState!==null?(Oe(),l.child=t.child,l.flags|=128,null):(Oe(),u=n.fallback,i=l.mode,n=Wi({mode:"visible",children:n.children},i),u=ke(u,i,c,null),u.flags|=2,n.return=l,u.return=l,n.sibling=u,l.child=n,ea(l,t.child,null,c),n=l.child,n.memoizedState=Rf(c),n.childLanes=xf(t,a,c),l.memoizedState=Uf,qn(null,n));if(Ae(l),nr(u)){if(a=u.nextSibling&&u.nextSibling.dataset,a)var f=a.dgst;return a=f,a!==""&&(n=Error(p(419)),n.stack="",n.digest=a,Jn({value:n,source:null,stack:null})),Uu(t,l,c)}if(vt||Pe(t,l,c,!1),a=(c&t.childLanes)!==0,vt||a){if(He.current!==null)return Uu(t,l,c);if(a=P,a!==null&&(n=I0(a,c),n!==0&&n!==i.retryLane))throw i.retryLane=n,oa(t,n),kt(a,t,n),Vo;return uo(u)||Di(),Uu(t,l,c)}return uo(u)?(l.flags|=192,l.child=t.child,null):(t=i.treeContext,at=yl(u.nextSibling),wt=l,q=!0,we=null,gl=!1,t!==null&&Md(l,t),l=Zo(l,n.children),l.flags|=134221824,l)}function Fs(t,l,e){t.lanes|=l;var a=t.alternate;a!==null&&(a.lanes|=l),Ju(t.return,l,e)}function $s(t){for(var l=null;t!==null;){var e=t.alternate;e!==null&&pi(e)===null&&(l=t),t=t.sibling}return l}function Ru(t,l,e,a,n,u){var i=t.memoizedState;i===null?t.memoizedState={isBackwards:l,rendering:null,renderingStartTime:0,last:a,tail:e,tailMode:n,treeForkCount:u}:(i.isBackwards=l,i.rendering=null,i.renderingStartTime=0,i.last=a,i.tail=e,i.tailMode=n,i.treeForkCount=u)}function jc(t){var l=t.child;for(t.child=null;l!==null;){var e=l.sibling;l.sibling=t.child,t.child=l,l=e}}function Hf(t,l,e){var a=l.pendingProps,n=a.revealOrder,u=a.tail;a=a.children;var i=Ct.current;if(l.flags&128)return Wn(l,i),null;var c=(i&2)!==0;if(c?(i=i&1|2,l.flags|=128):i&=1,Wn(l,i),n==="backwards"&&t!==null?(jc(t),yt(t,l,a,e),jc(t)):yt(t,l,a,e),a=q?Kn:0,!c&&t!==null&&(t.flags&128)!==0)t:for(t=l.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&Fs(t,e,l);else if(t.tag===19)Fs(t,e,l);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===l)break t;for(;t.sibling===null;){if(t.return===null||t.return===l)break t;t=t.return}t.sibling.return=t.return,t=t.sibling}switch(n){case"backwards":e=$s(l.child),e===null?(n=l.child,l.child=null):(n=e.sibling,e.sibling=null,jc(l)),Ru(l,!0,n,null,u,a);break;case"unstable_legacy-backwards":for(e=null,n=l.child,l.child=null;n!==null;){if(t=n.alternate,t!==null&&pi(t)===null){l.child=n;break}t=n.sibling,n.sibling=e,e=n,n=t}Ru(l,!0,e,null,u,a);break;case"together":Ru(l,!1,null,null,void 0,a);break;case"independent":l.memoizedState=null;break;default:e=$s(l.child),e===null?(n=l.child,l.child=null):(n=e.sibling,e.sibling=null),Ru(l,!1,n,e,u,a)}return l.child}function Is(t,l,e){var a=l.pendingProps;return pe(l,l.type,a.value),yt(t,l,a.children,e),l.child}function ae(t,l,e){if(t!==null&&(l.dependencies=t.dependencies),qe|=l.lanes,(e&l.childLanes)===0)if(t!==null){if(Pe(t,l,e,!1),(e&l.childLanes)===0)return null}else return null;if(t!==null&&l.child!==t.child)throw Error(p(153));if(l.child!==null){for(t=l.child,e=$l(t,t.pendingProps),l.child=e,e.return=l;t.sibling!==null;)t=t.sibling,e=e.sibling=$l(t,t.pendingProps),e.return=l;e.sibling=null}return l.child}function Ko(t,l){return(t.lanes&l)!==0?!0:(t=t.dependencies,!!(t!==null&&gi(t)))}function vg(t,l,e){switch(l.tag){case 3:fi(l,l.stateNode.containerInfo),pe(l,ht,t.memoizedState.cache),Ie();break;case 27:case 5:ff(l);break;case 4:fi(l,l.stateNode.containerInfo);break;case 10:pe(l,l.type,l.memoizedProps.value);break;case 31:if(l.memoizedState!==null)return l.flags|=128,Nf(l),null;break;case 13:var a=l.memoizedState;if(a!==null){if(a.dehydrated!==null)return Ae(l),l.flags|=128,null;a=Pe(t,l,e,!1);var n=l.child.childLanes;return a||(e&n)!==0?zm(t,l,e):(Ae(l),t=ae(t,l,e),t!==null?t.sibling:null)}Ae(l);break;case 19:if(l.flags&128)return Hf(t,l,e);if(n=(t.flags&128)!==0,a=(e&l.childLanes)!==0,a||(Pe(t,l,e,!1),a=(e&l.childLanes)!==0),n){if(a)return Hf(t,l,e);l.flags|=128}if(n=l.memoizedState,n!==null&&(n.rendering=null,n.tail=null,n.lastEffect=null),Wn(l,Ct.current),a)break;return null;case 22:return l.lanes=0,Tm(t,l,e,l.pendingProps);case 24:pe(l,ht,t.memoizedState.cache)}return ae(t,l,e)}function wm(t,l,e){if(t!==null)if(t.memoizedProps!==l.pendingProps)vt=!0;else{if(!Ko(t,e)&&(l.flags&128)===0)return vt=!1,vg(t,l,e);vt=(t.flags&131072)!==0}else vt=!1,q&&(l.flags&1048576)!==0&&Od(l,Kn,l.index);switch(l.lanes=0,l.tag){case 16:t:{var a=l.pendingProps;if(t=Qe(l.elementType),l.type=t,typeof t=="function")wo(t)?(a=na(t,a),l.tag=1,l=ks(null,l,t,a,e)):(l.tag=0,l=Df(null,l,t,a,e));else{if(t!=null){var n=t.$$typeof;if(n===ro){l.tag=11,l=Qs(null,l,t,a,e);break t}else if(n===so){l.tag=14,l=Vs(null,l,t,a,e);break t}else if(n===Bl){l.tag=10,l.type=t,l=Is(null,l,e);break t}}throw l=uf(t)||t,Error(p(306,l,""))}}return l;case 0:return Df(t,l,l.type,l.pendingProps,e);case 1:return a=l.type,n=na(a,l.pendingProps),ks(t,l,a,n,e);case 3:t:{if(fi(l,l.stateNode.containerInfo),t===null)throw Error(p(387));a=l.pendingProps;var u=l.memoizedState;n=u.element,Tf(t,l),Hn(l,a,null,e);var i=l.memoizedState;if(a=i.cache,pe(l,ht,a),a!==u.cache&&Sf(l,[ht],e,!0),xn(),a=i.element,u.isDehydrated)if(u={element:a,isDehydrated:!1,cache:i.cache},l.updateQueue.baseState=u,l.memoizedState=u,l.flags&256){l=Ws(t,l,a,e);break t}else if(a!==n){n=vl(Error(p(424)),l),Jn(n),l=Ws(t,l,a,e);break t}else for(t=l.stateNode.containerInfo,t.nodeType===9?t=t.body:t=t.nodeName==="HTML"?t.ownerDocument.body:t,at=yl(t.firstChild),wt=l,q=!0,we=null,gl=!0,e=xd(l,null,a,e),l.child=e;e;)e.flags=e.flags&-3|134221824,e=e.sibling;else{if(Ie(),a===n){l=ae(t,l,e);break t}yt(t,l,a,e)}l=l.child}return l;case 26:return pa(t,l),t===null?(e=N0(l.type,null,l.pendingProps,null))?l.memoizedState=e:q||(l.stateNode=m1(l.type,l.pendingProps,ze.current,l)):l.memoizedState=N0(l.type,t.memoizedProps,l.pendingProps,t.memoizedState),null;case 27:return ff(l),t===null&&q&&(a=l.stateNode=z1(l.type,l.pendingProps,ze.current),wt=l,gl=!0,n=at,je(l.type)?(io=n,at=yl(a.firstChild)):at=n),yt(t,l,l.pendingProps.children,e),pa(t,l),t===null&&(l.flags|=4194304),l.child;case 5:return t===null&&q&&((n=a=at)&&(a=cy(a,l.type,l.pendingProps,gl),a!==null?(l.stateNode=a,wt=l,at=yl(a.firstChild),gl=!1,n=!0):n=!1),n||xe(l)),ff(l),n=l.type,u=l.pendingProps,i=t!==null?t.memoizedProps:null,a=u.children,eo(n,u)?a=null:i!==null&&eo(n,i)&&(l.flags|=32),l.memoizedState!==null&&(n=Ro(t,l,ng,null,null,e),tn._currentValue=n),pa(t,l),yt(t,l,a,e),l.child;case 6:return t===null&&q&&((t=e=at)&&(e=fy(e,l.pendingProps,gl),e!==null?(l.stateNode=e,wt=l,at=null,t=!0):t=!1),t||xe(l)),null;case 13:return zm(t,l,e);case 4:return fi(l,l.stateNode.containerInfo),a=l.pendingProps,t===null?l.child=ea(l,null,a,e):yt(t,l,a,e),l.child;case 11:return Qs(t,l,l.type,l.pendingProps,e);case 7:return a=l.pendingProps,pa(t,l),yt(t,l,a,e),l.child;case 8:return yt(t,l,l.pendingProps.children,e),l.child;case 12:return yt(t,l,l.pendingProps.children,e),l.child;case 10:return Is(t,l,e);case 9:return n=l.type._context,a=l.pendingProps.children,ta(l),n=Ot(n),a=a(n),l.flags|=1,yt(t,l,a,e),l.child;case 14:return Vs(t,l,l.type,l.pendingProps,e);case 15:return Em(t,l,l.type,l.pendingProps,e);case 19:return Hf(t,l,e);case 31:return mg(t,l,e);case 22:return Tm(t,l,e,l.pendingProps);case 24:return ta(l),a=Ot(ht),t===null?(n=Ao(),n===null&&(n=P,u=_o(),n.pooledCache=u,u.refCount++,u!==null&&(n.pooledCacheLanes|=e),n=u),l.memoizedState={parent:a,cache:n},Mo(l),pe(l,ht,n)):((t.lanes&e)!==0&&(Tf(t,l),Hn(l,null,null,e),xn()),n=t.memoizedState,u=l.memoizedState,n.parent!==a?(n={parent:a,cache:a},l.memoizedState=n,l.lanes===0&&(l.memoizedState=l.updateQueue.baseState=n),pe(l,ht,a)):(a=u.cache,pe(l,ht,a),a!==n.cache&&Sf(l,[ht],e,!0))),yt(t,l,l.pendingProps.children,e),l.child;case 30:return l.stateNode===null&&(l.stateNode={autoName:null,paired:null,clones:null,ref:null}),a=l.pendingProps,a.name!=null&&a.name!=="auto"?l.flags|=t===null?18882560:18874368:q&&Qi(l),t!==null&&t.memoizedProps.name!==a.name?l.flags|=4194816:pa(t,l),yt(t,l,a.children,e),l.child;case 29:throw l.pendingProps}throw Error(p(156,l.tag))}function kl(t){t.flags|=4}function Gc(t,l,e,a,n){var u;if((u=(t.mode&32)!==0)&&(u=e===null?O0(l,a):O0(l,a)&&(a.src!==e.src||a.srcSet!==e.srcSet)),u){if(t.flags|=16777216,(n&335544128)===n)if(t.stateNode.complete)t.flags|=8192;else if(Pm())t.flags|=8192;else throw Fe=yi,Oo}else t.flags&=-16777217}function Ps(t,l){if(l.type!=="stylesheet"||(l.state.loading&4)!==0)t.flags&=-16777217;else if(t.flags|=16777216,!A1(l))if(Pm())t.flags|=8192;else throw Fe=yi,Oo}function xu(t,l){l!==null&&(t.flags|=4),t.flags&16384&&(l=t.tag!==22?W0():536870912,t.lanes|=l,ka|=l)}function Sn(t,l){if(!q)switch(t.tailMode){case"visible":break;case"collapsed":for(var e=t.tail,a=null;e!==null;)e.alternate!==null&&(a=e),e=e.sibling;a===null?l||t.tail===null?t.tail=null:t.tail.sibling=null:a.sibling=null;break;default:for(l=t.tail,e=null;l!==null;)l.alternate!==null&&(e=l),l=l.sibling;e===null?t.tail=null:e.sibling=null}}function et(t){var l=t.alternate!==null&&t.alternate.child===t.child,e=0,a=0;if(l)for(var n=t.child;n!==null;)e|=n.lanes|n.childLanes,a|=n.subtreeFlags&1206910976,a|=n.flags&1206910976,n.return=t,n=n.sibling;else for(n=t.child;n!==null;)e|=n.lanes|n.childLanes,a|=n.subtreeFlags,a|=n.flags,n.return=t,n=n.sibling;return t.subtreeFlags|=a,t.childLanes=e,l}function gg(t,l,e){var a=l.pendingProps;switch(No(l),l.tag){case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return et(l),null;case 1:return et(l),null;case 3:return e=l.stateNode,a=null,t!==null&&(a=t.memoizedState.cache),l.memoizedState.cache!==a&&(l.flags|=2048),Il(ht),Va(),e.pendingContext&&(e.context=e.pendingContext,e.pendingContext=null),(t===null||t.child===null)&&(ya(l)?kl(l):t===null||t.memoizedState.isDehydrated&&(l.flags&256)===0||(l.flags|=1024,Hc())),et(l),null;case 26:var n=l.type,u=l.memoizedState;return t===null?(kl(l),u!==null?(et(l),Ps(l,u)):(et(l),Gc(l,n,null,a,e))):u?u!==t.memoizedState?(kl(l),et(l),Ps(l,u)):(et(l),l.flags&=-16777217):(t=t.memoizedProps,t!==a&&kl(l),et(l),Gc(l,n,t,a,e)),null;case 27:if(oi(l),e=ze.current,n=l.type,t!==null&&l.stateNode!=null)t.memoizedProps!==a&&kl(l);else{if(!a){if(l.stateNode===null)throw Error(p(166));return et(l),l.subtreeFlags&=-33554433,null}t=Gl.current,ya(l)?_s(l,t):(t=z1(n,a,e),l.stateNode=t,kl(l))}return et(l),l.subtreeFlags&=-33554433,null;case 5:if(oi(l),n=l.type,t!==null&&l.stateNode!=null)t.memoizedProps!==a&&kl(l);else{if(!a){if(l.stateNode===null)throw Error(p(166));return et(l),l.subtreeFlags&=-33554433,null}if(u=Gl.current,ya(l))_s(l,u);else{var i=Pn(ze.current);switch(u){case 1:u=i.createElementNS("http://www.w3.org/2000/svg",n);break;case 2:u=i.createElementNS("http://www.w3.org/1998/Math/MathML",n);break;default:switch(n){case"svg":u=i.createElementNS("http://www.w3.org/2000/svg",n);break;case"math":u=i.createElementNS("http://www.w3.org/1998/Math/MathML",n);break;case"script":u=i.createElement("div"),u.innerHTML="<script><\/script>",u=u.removeChild(u.firstChild);break;case"select":u=typeof a.is=="string"?i.createElement("select",{is:a.is}):i.createElement("select"),a.multiple?u.multiple=!0:a.size&&(u.size=a.size);break;default:u=typeof a.is=="string"?i.createElement(n,{is:a.is}):i.createElement(n)}}u[At]=l,u[Ft]=a;t:for(i=l.child;i!==null;){if(i.tag===5||i.tag===6)u.appendChild(i.stateNode);else if(i.tag!==4&&i.tag!==27&&i.child!==null){i.child.return=i,i=i.child;continue}if(i===l)break t;for(;i.sibling===null;){if(i.return===null||i.return===l)break t;i=i.return}i.sibling.return=i.return,i=i.sibling}l.stateNode=u;t:switch(Dt(u,n,a),n){case"button":case"input":case"select":case"textarea":a=!!a.autoFocus;break t;case"img":a=!0;break t;default:a=!1}a&&kl(l)}}return et(l),l.subtreeFlags&=-33554433,Gc(l,l.type,t===null?null:t.memoizedProps,l.pendingProps,e),null;case 6:if(t&&l.stateNode!=null)t.memoizedProps!==a&&kl(l);else{if(typeof a!="string"&&l.stateNode===null)throw Error(p(166));if(t=ze.current,ya(l)){if(t=l.stateNode,e=l.memoizedProps,a=null,n=wt,n!==null)switch(n.tag){case 27:case 5:a=n.memoizedProps}t[At]=l,t=!!(t.nodeValue===e||a!==null&&a.suppressHydrationWarning===!0||s1(t.nodeValue,e)),t||xe(l,!0)}else t=Pn(t).createTextNode(a),t[At]=l,l.stateNode=t}return et(l),null;case 31:if(e=l.memoizedState,t===null||t.memoizedState!==null){if(a=ya(l),e!==null){if(t===null){if(!a)throw Error(p(318));if(t=l.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(p(557));t[At]=l}else Ie(),(l.flags&128)===0&&(l.memoizedState=null),l.flags|=4;et(l),t=!1}else e=Hc(),t!==null&&t.memoizedState!==null&&(t.memoizedState.hydrationErrors=e),t=!0;if(!t)return l.flags&256?(Pt(l),l):(Pt(l),null);if((l.flags&128)!==0)throw Error(p(558))}return et(l),null;case 13:if(a=l.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(n=ya(l),a!==null&&a.dehydrated!==null){if(t===null){if(!n)throw Error(p(318));if(n=l.memoizedState,n=n!==null?n.dehydrated:null,!n)throw Error(p(317));n[At]=l}else Ie(),(l.flags&128)===0&&(l.memoizedState=null),l.flags|=4;et(l),n=!1}else n=Hc(),t!==null&&t.memoizedState!==null&&(t.memoizedState.hydrationErrors=n),n=!0;if(!n)return l.flags&256?(Pt(l),l):(Pt(l),null)}return Pt(l),(l.flags&128)!==0?(l.lanes=e,l):(e=a!==null,t=t!==null&&t.memoizedState!==null,e&&(a=l.child,n=null,a.alternate!==null&&a.alternate.memoizedState!==null&&a.alternate.memoizedState.cachePool!==null&&(n=a.alternate.memoizedState.cachePool.pool),u=null,a.memoizedState!==null&&a.memoizedState.cachePool!==null&&(u=a.memoizedState.cachePool.pool),u!==n&&(a.flags|=2048)),e!==t&&e&&(l.child.flags|=8192),xu(l,l.updateQueue),et(l),null);case 4:return Va(),t===null&&lr(l.stateNode.containerInfo),l.flags|=67108864,et(l),null;case 10:return Il(l.type),et(l),null;case 19:if(Do(l),a=l.memoizedState,a===null)return et(l),null;if(n=(l.flags&128)!==0,u=a.rendering,u===null)if(n)Sn(a,!1);else{if(rt!==0||t!==null&&(t.flags&128)!==0)for(t=l.child;t!==null;){if(u=pi(t),u!==null){for(l.flags|=128,Sn(a,!1),t=u.updateQueue,l.updateQueue=t,xu(l,t),l.subtreeFlags=0,t=e,e=l.child;e!==null;)_d(e,t),e=e.sibling;return Wn(l,Ct.current&1|2),q&&Wl(l,a.treeForkCount),l.child}t=t.sibling}a.tail!==null&&el()>Mi&&(l.flags|=128,n=!0,Sn(a,!1),l.lanes=4194304)}else{if(!n)if(t=pi(u),t!==null){if(l.flags|=128,n=!0,t=t.updateQueue,l.updateQueue=t,xu(l,t),Sn(a,!0),a.tail===null&&a.tailMode!=="collapsed"&&a.tailMode!=="visible"&&!u.alternate&&!q)return et(l),null}else 2*el()-a.renderingStartTime>Mi&&e!==536870912&&(l.flags|=128,n=!0,Sn(a,!1),l.lanes=4194304);a.isBackwards?(u.sibling=l.child,l.child=u):(t=a.last,t!==null?t.sibling=u:l.child=u,a.last=u)}if(a.tail!==null){t=a.tail;t:{for(e=t;e!==null;){if(e.alternate!==null){e=!1;break t}e=e.sibling}e=!0}return a.rendering=t,a.tail=t.sibling,a.renderingStartTime=el(),t.sibling=null,u=Ct.current,u=n?u&1|2:u&1,a.tailMode==="visible"||a.tailMode==="collapsed"||!e||q?Wn(l,u):(e=u,nt(Ut,l),nt(Ct,e),Bt===null&&(Bt=l)),q&&Wl(l,a.treeForkCount),t}return et(l),null;case 22:case 23:return Pt(l),Co(),a=l.memoizedState!==null,t!==null?t.memoizedState!==null!==a&&(l.flags|=8192):a&&(l.flags|=8192),a?(e&536870912)!==0&&(l.flags&128)===0&&(et(l),l.subtreeFlags&6&&(l.flags|=8192)):et(l),e=l.updateQueue,e!==null&&xu(l,e.retryQueue),e=null,t!==null&&t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(e=t.memoizedState.cachePool.pool),a=null,l.memoizedState!==null&&l.memoizedState.cachePool!==null&&(a=l.memoizedState.cachePool.pool),a!==e&&(l.flags|=2048),t!==null&&Mt(We),null;case 24:return e=null,t!==null&&(e=t.memoizedState.cache),l.memoizedState.cache!==e&&(l.flags|=2048),Il(ht),et(l),null;case 25:return null;case 30:return l.flags|=33554432,et(l),null}throw Error(p(156,l.tag))}function yg(t,l){switch(No(l),l.tag){case 1:return t=l.flags,t&65536?(l.flags=t&-65537|128,l):null;case 3:return Il(ht),Va(),t=l.flags,(t&65536)!==0&&(t&128)===0?(l.flags=t&-65537|128,l):null;case 26:case 27:case 5:return oi(l),null;case 31:if(l.memoizedState!==null){if(Pt(l),l.alternate===null)throw Error(p(340));Ie()}return t=l.flags,t&65536?(l.flags=t&-65537|128,l):null;case 13:if(Pt(l),t=l.memoizedState,t!==null&&t.dehydrated!==null){if(l.alternate===null)throw Error(p(340));Ie()}return t=l.flags,t&65536?(l.flags=t&-65537|128,l):null;case 19:return Do(l),t=l.flags,t&65536?(l.flags=t&-65537|128,t=l.memoizedState,t!==null&&(t.rendering=null,t.tail=null),l.flags|=4,l):null;case 4:return Va(),null;case 10:return Il(l.type),null;case 22:case 23:return Pt(l),Co(),t!==null&&Mt(We),t=l.flags,t&65536?(l.flags=t&-65537|128,l):null;case 24:return Il(ht),null;case 25:return null;default:return null}}function Nm(t,l){switch(No(l),l.tag){case 3:Il(ht),Va();break;case 26:case 27:case 5:oi(l);break;case 4:Va();break;case 31:l.memoizedState!==null&&Pt(l);break;case 13:Pt(l);break;case 19:Do(l);break;case 10:Il(l.type);break;case 22:case 23:Pt(l),Co(),t!==null&&Mt(We);break;case 24:Il(ht)}}function du(t,l){try{var e=l.updateQueue,a=e!==null?e.lastEffect:null;if(a!==null){var n=a.next;e=n;do{if((e.tag&t)===t){a=void 0;var u=e.create,i=e.inst;a=u(),i.destroy=a}e=e.next}while(e!==n)}}catch(c){F(l,l.return,c)}}function Be(t,l,e){try{var a=l.updateQueue,n=a!==null?a.lastEffect:null;if(n!==null){var u=n.next;a=u;do{if((a.tag&t)===t){var i=a.inst,c=i.destroy;if(c!==void 0){i.destroy=void 0,n=l;var f=e,s=c;try{s()}catch(v){F(n,f,v)}}}a=a.next}while(a!==u)}}catch(v){F(l,l.return,v)}}function _m(t){var l=t.updateQueue;if(l!==null){var e=t.stateNode;try{Bd(l,e)}catch(a){F(t,t.return,a)}}}function Am(t,l,e){e.props=na(t.type,t.memoizedProps),e.state=t.memoizedState;try{e.componentWillUnmount()}catch(a){F(t,l,a)}}function xl(t,l){try{var e=t.ref;if(e!==null){switch(t.tag){case 26:case 27:case 5:var a=t.stateNode;break;case 30:var n=t.stateNode,u=te(t.memoizedProps,n);(n.ref===null||n.ref.name!==u)&&(n.ref=y1(u)),a=n.ref;break;case 7:if(t.stateNode===null){var i=new cl(t);Wt(t.child,!1,uy,i,void 0,void 0),t.stateNode=i}a=t.stateNode;break;default:a=t.stateNode}typeof e=="function"?t.refCleanup=e(a):e.current=a}}catch(c){F(t,l,c)}}function _t(t,l){var e=t.ref,a=t.refCleanup;if(e!==null)if(typeof a=="function")try{a()}catch(n){F(t,l,n)}finally{t.refCleanup=null,t=t.alternate,t!=null&&(t.refCleanup=null)}else if(typeof e=="function")try{e(null)}catch(n){F(t,l,n)}else e.current=null}function wi(t,l){if((t.tag===5||t.tag===27||t.tag===6)&&t.alternate===null&&l!==null)for(var e=0;e<l.length;e++)E1(t.stateNode,l[e])}function t0(t){for(var l=t.return;l!==null&&(ko(l)&&E1(t.stateNode,l.stateNode),!Jo(l));)l=l.return}function Yn(t){for(var l=t.return;l!==null&&(ko(l)&&iy(t.stateNode,l.stateNode),!Jo(l));)l=l.return}function Jo(t){return t.tag===5||t.tag===3||t.tag===27}function ko(t){return t&&t.tag===7&&t.stateNode!==null}function Bf(t){var l=t.type,e=t.memoizedProps,a=t.stateNode;try{t:switch(l){case"button":case"input":case"select":case"textarea":e.autoFocus&&a.focus();break t;case"img":e.src?a.src=e.src:e.srcSet&&(a.srcset=e.srcSet)}}catch(n){F(t,t.return,n)}}function Lc(t,l,e){try{var a=t.stateNode;Lg(a,t.type,e,l),a[Ft]=l}catch(n){F(t,t.return,n)}}function Om(t){return t.tag===5||t.tag===3||t.tag===26||t.tag===27&&je(t.type)||t.tag===4}function Xc(t){t:for(;;){for(;t.sibling===null;){if(t.return===null||Om(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.tag===27&&je(t.type)||t.flags&2||t.child===null||t.tag===4)continue t;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function qf(t,l,e,a){var n=t.tag;if(n===5||n===6)n=t.stateNode,l?(e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e).insertBefore(n,l):(l=e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,l.appendChild(n),e=e._reactRootContainer,e!=null||l.onclick!==null||(l.onclick=ql)),wi(t,a),Q=!0;else if(n!==4&&(n===27&&(wi(t,a),a=null,je(t.type)&&(e=t.stateNode,l=null)),t=t.child,t!==null))for(qf(t,l,e,a),t=t.sibling;t!==null;)qf(t,l,e,a),t=t.sibling}function Ni(t,l,e,a){var n=t.tag;if(n===5||n===6)n=t.stateNode,l?e.insertBefore(n,l):e.appendChild(n),wi(t,a),Q=!0;else if(n!==4&&(n===27&&(wi(t,a),a=null,je(t.type)&&(e=t.stateNode)),t=t.child,t!==null))for(Ni(t,l,e,a),t=t.sibling;t!==null;)Ni(t,l,e,a),t=t.sibling}function Mm(t){var l=t.stateNode,e=t.memoizedProps;try{for(var a=t.type,n=l.attributes;n.length;)l.removeAttributeNode(n[0]);Dt(l,a,e),l[At]=t,l[Ft]=e}catch(u){F(t,t.return,u)}}var _i=!1,tl=null;function l0(t){(t.tag===30||(t.subtreeFlags&33554432)!==0)&&(_i=!0)}var Hl=null;function e0(){var t=Hl;return Hl=null,t}var Kt=0;function cn(t,l,e,a,n){return Kt=0,Cm(t.child,l,e,a,n)}function Cm(t,l,e,a,n){for(var u=!1;t!==null;){if(t.tag===5){var i=t.stateNode;if(a!==null){var c=ao(i);a.push(c),c.view&&(u=!0)}else u||ao(i).view&&(u=!0);_i=!0,h1(i,Kt===0?l:l+"_"+Kt,e),Kt++}else(t.tag!==22||t.memoizedState===null)&&(t.tag===30&&n||Cm(t.child,l,e,a,n)&&(u=!0));t=t.sibling}return u}function Xl(t,l){for(;t!==null;)t.tag===5?v1(t.stateNode,t.memoizedProps):(t.tag!==22||t.memoizedState===null)&&(t.tag===30&&l||Xl(t.child,l)),t=t.sibling}function Iu(t){if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if((t.tag!==22||t.memoizedState===null)&&(Iu(t),t.tag===30&&(t.flags&18874368)!==0&&t.stateNode.paired)){var l=t.memoizedProps;if(l.name==null||l.name==="auto")throw Error(p(544));var e=l.name;l=ie(l.default,l.share),l!=="none"&&(cn(t,e,l,null,!1)||Xl(t.child,!1))}t=t.sibling}}function Yf(t,l){if(t.tag===30){var e=t.stateNode,a=t.memoizedProps,n=te(a,e),u=ie(a.default,e.paired?a.share:a.enter);u!=="none"?cn(t,n,u,null,!1)?(Iu(t),e.paired||l||Wa(t,a.onEnter)):Xl(t.child,!1):Iu(t)}else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)Yf(t,l),t=t.sibling;else Iu(t)}function jf(t){if(tl!==null&&tl.size!==0){var l=tl;if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if(t.tag!==22||t.memoizedState===null){if(t.tag===30&&(t.flags&18874368)!==0){var e=t.memoizedProps,a=e.name;if(a!=null&&a!=="auto"){var n=l.get(a);if(n!==void 0){var u=ie(e.default,e.share);if(u!=="none"&&(cn(t,a,u,null,!1)?(u=t.stateNode,n.paired=u,u.paired=n,Wa(t,e.onShare)):Xl(t.child,!1)),l.delete(a),l.size===0)break}}}jf(t)}t=t.sibling}}}function Gf(t){if(t.tag===30){var l=t.memoizedProps,e=te(l,t.stateNode),a=tl!==null?tl.get(e):void 0,n=ie(l.default,a!==void 0?l.share:l.exit);n!=="none"&&(cn(t,e,n,null,!1)?a!==void 0?(n=t.stateNode,a.paired=n,n.paired=a,tl.delete(e),Wa(t,l.onShare)):Wa(t,l.onExit):Xl(t.child,!1)),tl!==null&&jf(t)}else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)Gf(t),t=t.sibling;else tl!==null&&jf(t)}function Dm(t){for(t=t.child;t!==null;){if(t.tag===30){var l=t.memoizedProps,e=te(l,t.stateNode);l=ie(l.default,l.update),t.flags&=-5,l!=="none"&&cn(t,e,l,t.memoizedState=[],!1)}else(t.subtreeFlags&33554432)!==0&&Dm(t);t=t.sibling}}function Lf(t){if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if(t.tag!==22||t.memoizedState===null){if(t.tag===30&&(t.flags&18874368)!==0){var l=t.stateNode;l.paired!==null&&(l.paired=null,Xl(t.child,!1))}Lf(t)}t=t.sibling}}function Pu(t){if(t.tag===30)t.stateNode.paired=null,Xl(t.child,!1),Lf(t);else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)Pu(t),t=t.sibling;else Lf(t)}function Um(t){for(t=t.child;t!==null;)t.tag===30?Xl(t.child,!1):(t.subtreeFlags&33554432)!==0&&Um(t),t=t.sibling}function Wo(t,l,e,a,n,u,i){for(var c=!1;l!==null;){if(l.tag===5){var f=l.stateNode;if(u!==null&&Kt<u.length){var s=u[Kt],v=ao(f);(s.view||v.view)&&(c=!0);var g;if(g=(t.flags&4)===0)if(v.clip)g=!0;else{g=s.rect;var r=v.rect;g=g.y!==r.y||g.x!==r.x||g.height!==r.height||g.width!==r.width}g&&(t.flags|=4),v.abs?v=!s.abs:(s=s.rect,v=v.rect,v=s.height!==v.height||s.width!==v.width),v&&(t.flags|=32)}else t.flags|=32;(t.flags&4)!==0&&h1(f,Kt===0?e:e+"_"+Kt,n),c&&(t.flags&4)!==0||(Hl===null&&(Hl=[]),Hl.push(f,Kt===0?a:a+"_"+Kt,l.memoizedProps)),Kt++}else(l.tag!==22||l.memoizedState===null)&&(l.tag===30&&i?t.flags|=l.flags&32:Wo(t,l.child,e,a,n,u,i)&&(c=!0));l=l.sibling}return c}function Rm(t,l){for(t=t.child;t!==null;){if(t.tag===30){var e=t.memoizedProps,a=t.stateNode,n=te(e,a),u=ie(e.default,e.update);if(l){a=a.clones;var i=a===null?null:a.map(Jg)}else i=t.memoizedState,t.memoizedState=null;a=t;var c=t.child;Kt=0,n=Wo(a,c,n,n,u,i,!1),(t.flags&4)!==0&&n&&(l||Wa(t,e.onUpdate))}else(t.subtreeFlags&33554432)!==0&&Rm(t,l);t=t.sibling}}var Et=!1,J=!1,Dl=!1,Qc=!1,a0=typeof WeakSet=="function"?WeakSet:Set,Tt=null,Ul=!1,On=!1,Ai=!1,Xf=!1;function bg(t,l,e){if(t=t.containerInfo,to=ln,t=bd(t),Eo(t)){if("selectionStart"in t)var a={start:t.selectionStart,end:t.selectionEnd};else t:{a=(a=t.ownerDocument)&&a.defaultView||window;var n=a.getSelection&&a.getSelection();if(n&&n.rangeCount!==0){a=n.anchorNode;var u=n.anchorOffset,i=n.focusNode;n=n.focusOffset;try{a.nodeType,i.nodeType}catch{a=null;break t}var c=0,f=-1,s=-1,v=0,g=0,r=t,m=null;l:for(;;){for(var E;r!==a||u!==0&&r.nodeType!==3||(f=c+u),r!==i||n!==0&&r.nodeType!==3||(s=c+n),r.nodeType===3&&(c+=r.nodeValue.length),(E=r.firstChild)!==null;)m=r,r=E;for(;;){if(r===t)break l;if(m===a&&++v===u&&(f=c),m===i&&++g===n&&(s=c),(E=r.nextSibling)!==null)break;r=m,m=r.parentNode}r=E}a=f===-1||s===-1?null:{start:f,end:s}}else a=null}a=a||{start:0,end:0}}else a=null;for(lo={focusedElem:t,selectionRange:a},ln=!1,e=(e&335544064)===e,Tt=l,l=e?9270:1024;Tt!==null;){if(t=Tt,e&&(a=t.deletions,a!==null))for(u=0;u<a.length;u++)e&&Gf(a[u]);if(t.alternate===null&&(t.flags&2)!==0)e&&l0(t),Hu(e);else{if(t.tag===22){if(a=t.alternate,t.memoizedState!==null){a!==null&&a.memoizedState===null&&e&&Gf(a),Hu(e);continue}else if(a!==null&&a.memoizedState!==null){e&&l0(t),Hu(e);continue}}a=t.child,(t.subtreeFlags&l)!==0&&a!==null?(a.return=t,Tt=a):(e&&Dm(t),Hu(e))}}tl=null}function Hu(t){for(;Tt!==null;){var l=Tt,e=t,a=l.alternate,n=l.flags;switch(l.tag){case 0:case 11:case 15:break;case 1:if((n&1024)!==0&&a!==null){e=void 0,n=a.memoizedProps,a=a.memoizedState;var u=l.stateNode;try{var i=na(l.type,n);e=u.getSnapshotBeforeUpdate(i,a),u.__reactInternalSnapshotBeforeUpdate=e}catch(c){F(l,l.return,c)}}break;case 3:if((n&1024)!==0){if(a=l.stateNode.containerInfo,e=a.nodeType,e===9)no(a);else if(e===1)switch(a.nodeName){case"HEAD":case"HTML":case"BODY":no(a);break;default:a.textContent=""}}break;case 5:case 26:case 27:case 6:case 4:case 17:break;case 30:e&&a!==null&&(e=te(a.memoizedProps,a.stateNode),n=l.memoizedProps,n=ie(n.default,n.update),n!=="none"&&cn(a,e,n,a.memoizedState=[],!0));break;default:if((n&1024)!==0)throw Error(p(163))}if(a=l.sibling,a!==null){a.return=l.return,Tt=a;break}Tt=l.return}}function xm(t,l,e){var a=e.flags;switch(e.tag){case 0:case 11:case 15:Rl(t,e),a&4&&du(5,e);break;case 1:if(Rl(t,e),a&4)if(t=e.stateNode,l===null)try{t.componentDidMount()}catch(i){F(e,e.return,i)}else{var n=na(e.type,l.memoizedProps);l=l.memoizedState;try{t.componentDidUpdate(n,l,t.__reactInternalSnapshotBeforeUpdate)}catch(i){F(e,e.return,i)}}a&64&&_m(e),a&512&&xl(e,e.return);break;case 3:if(Rl(t,e),a&64&&(t=e.updateQueue,t!==null)){if(l=null,e.child!==null)switch(e.child.tag){case 27:case 5:l=e.child.stateNode;break;case 1:l=e.child.stateNode}try{Bd(t,l)}catch(i){F(e,e.return,i)}}break;case 27:l===null&&a&4&&Mm(e);case 26:case 5:Rl(t,e),l===null&&a&4&&Bf(e),a&512&&xl(e,e.return);break;case 12:Rl(t,e);break;case 31:Rl(t,e),a&4&&Ym(t,e);break;case 13:Rl(t,e),a&4&&jm(t,e),a&64&&(t=e.memoizedState,t!==null&&(t=t.dehydrated,t!==null&&(e=Cg.bind(null,e),oy(t,e))));break;case 22:if(a=e.memoizedState!==null||Et,!a){var u=l!==null&&l.memoizedState!==null||J;l=Et,n=J,Et=a,(J=u)&&!n?(a=2,(e.subtreeFlags&8772)!==0&&(a|=1),Tl(t,e,a)):Rl(t,e),Et=l,J=n}break;case 30:Rl(t,e),a&512&&xl(e,e.return);break;case 7:a&512&&xl(e,e.return);default:Rl(t,e)}}function Qf(t,l){for(t=t.child;t!==null;)Hm(t,l),t=t.sibling}function Hm(t,l){switch(t.tag){case 5:case 26:try{var e=t.stateNode;if(l){var a=e.style;typeof a.setProperty=="function"?a.setProperty("display","none","important"):a.display="none"}else{var n=t.stateNode,u=t.memoizedProps.style,i=u!=null&&u.hasOwnProperty("display")?u.display:null;n.style.display=i==null||typeof i=="boolean"?"":(""+i).trim()}}catch(f){F(t,t.return,f)}Vf(t,l);break;case 6:try{t.stateNode.nodeValue=l?"":t.memoizedProps,Q=!0}catch(f){F(t,t.return,f)}break;case 18:try{var c=t.stateNode;l?p0(c,!0):p0(t.stateNode,!1)}catch(f){F(t,t.return,f)}break;case 22:case 23:t.memoizedState===null&&Qf(t,l);break;default:Qf(t,l)}}function Vf(t,l){if(t.subtreeFlags&67108864)for(t=t.child;t!==null;){t:{var e=t,a=l;switch(e.tag){case 4:Hm(e,a);break t;case 22:e.memoizedState===null&&Vf(e,a);break t;default:Vf(e,a)}}t=t.sibling}}function Bm(t){var l=t.alternate;l!==null&&(t.alternate=null,Bm(l)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(l=t.stateNode,l!==null&&qi(l)),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}var it=null,Vt=!1;function El(t,l,e){for(e=e.child;e!==null;)qm(t,l,e),e=e.sibling}function qm(t,l,e){if(al&&typeof al.onCommitFiberUnmount=="function")try{al.onCommitFiberUnmount(uu,e)}catch{}switch(e.tag){case 26:J||_t(e,l),El(t,l,e),e.memoizedState?e.memoizedState.count--:e.stateNode&&!J&&(e=e.stateNode,e.parentNode.removeChild(e));break;case 27:J||_t(e,l),Yn(e);var a=it,n=Vt;je(e.type)&&(it=e.stateNode,Vt=!1),El(t,l,e),w1(e.stateNode,e.type,e.memoizedProps),it=a,Vt=n;break;case 5:J||_t(e,l),Yn(e);case 6:if(e.tag===6&&Yn(e),a=it,n=Vt,it=null,El(t,l,e),it=a,Vt=n,it!==null)if(Vt)try{(it.nodeType===9?it.body:it.nodeName==="HTML"?it.ownerDocument.body:it).removeChild(e.stateNode),Q=!0}catch(u){F(e,l,u)}else try{it.removeChild(e.stateNode),Q=!0}catch(u){F(e,l,u)}break;case 18:it!==null&&(Vt?(t=it,b0(t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t,e.stateNode),en(t)):b0(it,e.stateNode));break;case 4:a=it,n=Vt,it=e.stateNode.containerInfo,Vt=!0,El(t,l,e),it=a,Vt=n;break;case 0:case 11:case 14:case 15:Be(2,e,l),J||Be(4,e,l),El(t,l,e);break;case 1:J||(_t(e,l),a=e.stateNode,typeof a.componentWillUnmount=="function"&&Am(e,l,a)),El(t,l,e);break;case 21:El(t,l,e);break;case 22:J=(a=J)||e.memoizedState!==null,El(t,l,e),J=a;break;case 30:_t(e,l),El(t,l,e);break;case 7:J||_t(e,l),El(t,l,e);break;default:El(t,l,e)}}function Ym(t,l){if(l.memoizedState===null&&(t=l.alternate,t!==null&&(t=t.memoizedState,t!==null))){t=t.dehydrated;try{en(t)}catch(e){F(l,l.return,e)}}}function jm(t,l){if(l.memoizedState===null&&(t=l.alternate,t!==null&&(t=t.memoizedState,t!==null&&(t=t.dehydrated,t!==null))))try{en(t)}catch(e){F(l,l.return,e)}}function pg(t){switch(t.tag){case 31:case 13:case 19:var l=t.stateNode;return l===null&&(l=t.stateNode=new a0),l;case 22:return t=t.stateNode,l=t._retryCache,l===null&&(l=t._retryCache=new a0),l;default:throw Error(p(435,t.tag))}}function Bu(t,l){var e=pg(t);l.forEach(function(a){if(!e.has(a)){e.add(a);var n=Dg.bind(null,t,a);a.then(n,n)}})}function Gt(t,l,e){var a=l.deletions;if(a!==null)for(var n=0;n<a.length;n++){var u=a[n],i=t,c=l,f=c;t:for(;f!==null;){switch(f.tag){case 27:if(je(f.type)){it=f.stateNode,Vt=!1;break t}break;case 5:it=f.stateNode,Vt=!1;break t;case 3:case 4:it=f.stateNode.containerInfo,Vt=!0;break t}f=f.return}if(it===null)throw Error(p(160));qm(i,c,u),it=null,Vt=!1,i=u.alternate,i!==null&&(i.return=null),u.return=null}if(l.subtreeFlags&13886)for(l=l.child;l!==null;)Gm(l,t,e),l=l.sibling}var zl=null;function Gm(t,l,e){var a=t.alternate,n=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(n&4&&(a=t.updateQueue,a=a!==null?a.events:null,a!==null))for(var u=0;u<a.length;u++){var i=a[u];i.ref.impl=i.nextImpl}Gt(l,t,e),Lt(t),n&4&&(Be(3,t,t.return),du(3,t),Be(5,t,t.return));break;case 1:Gt(l,t,e),Lt(t),n&512&&(J||a===null||_t(a,a.return)),n&64&&Et&&(t=t.updateQueue,t!==null&&(l=t.callbacks,l!==null&&(e=t.shared.hiddenCallbacks,t.shared.hiddenCallbacks=e===null?l:e.concat(l))));break;case 26:if(u=zl,Gt(l,t,e),Lt(t),n&512&&(J||a===null||_t(a,a.return)),n&4)if(n=a!==null?a.memoizedState:null,e=t.memoizedState,a===null)if(e===null)if(t.stateNode===null)if(Et)t.stateNode=m1(t.type,t.memoizedProps,l.containerInfo,t);else{t:{l=t.type,e=t.memoizedProps,n=u.ownerDocument||u;l:switch(l){case"title":a=n.getElementsByTagName("title")[0],(!a||a[fu]||a[At]||a.namespaceURI==="http://www.w3.org/2000/svg"||a.hasAttribute("itemprop"))&&(a=n.createElement(l),n.head.insertBefore(a,n.querySelector("head > title"))),Dt(a,l,e),a[At]=t,zt(a),l=a;break t;case"link":if(u=A0("link","href",n).get(l+(e.href||""))){for(i=0;i<u.length;i++)if(a=u[i],a.getAttribute("href")===(e.href==null||e.href===""?null:e.href)&&a.getAttribute("rel")===(e.rel==null?null:e.rel)&&a.getAttribute("title")===(e.title==null?null:e.title)&&a.getAttribute("crossorigin")===(e.crossOrigin==null?null:e.crossOrigin)){u.splice(i,1);break l}}a=n.createElement(l),Dt(a,l,e),n.head.appendChild(a);break;case"meta":if(u=A0("meta","content",n).get(l+(e.content||""))){for(i=0;i<u.length;i++)if(a=u[i],a.getAttribute("content")===(e.content==null?null:""+e.content)&&a.getAttribute("name")===(e.name==null?null:e.name)&&a.getAttribute("property")===(e.property==null?null:e.property)&&a.getAttribute("http-equiv")===(e.httpEquiv==null?null:e.httpEquiv)&&a.getAttribute("charset")===(e.charSet==null?null:e.charSet)){u.splice(i,1);break l}}a=n.createElement(l),Dt(a,l,e),n.head.appendChild(a);break;default:throw Error(p(468,l))}a[At]=t,zt(a),l=a}t.stateNode=l}else Et||co(u,t.type,t.stateNode);else t.stateNode=_0(u,e,t.memoizedProps);else n!==e?(n===null?(l=a.stateNode,l===null||J||l.parentNode.removeChild(l)):n.count--,e===null?Et||co(u,t.type,t.stateNode):_0(u,e,t.memoizedProps)):e===null&&t.stateNode!==null&&Lc(t,t.memoizedProps,a.memoizedProps);break;case 27:Gt(l,t,e),Lt(t),n&512&&(J||a===null||_t(a,a.return)),a!==null&&n&4&&Lc(t,t.memoizedProps,a.memoizedProps);break;case 5:if(u=Dl,Dl=!1,Gt(l,t,e),Dl=u,Lt(t),n&512&&(J||a===null||_t(a,a.return)),t.flags&32){l=t.stateNode;try{Ka(l,""),Q=!0}catch(v){F(t,t.return,v)}}n&4&&t.stateNode!=null&&(l=t.memoizedProps,Lc(t,l,a!==null?a.memoizedProps:l)),n&1024&&(Qc=!0);break;case 6:if(Gt(l,t,e),Lt(t),n&4){if(t.stateNode===null)throw Error(p(162));l=t.memoizedProps,e=t.stateNode;try{e.nodeValue=l,Q=!0}catch(v){F(t,t.return,v)}}break;case 3:if(Q=!1,ai=null,u=zl,zl=tu(l.containerInfo),Gt(l,t,e),zl=u,Lt(t),n&4&&a!==null&&a.memoizedState.isDehydrated)try{en(l.containerInfo)}catch(v){F(t,t.return,v)}Qc&&(Qc=!1,Lm(t)),Q=!1;break;case 4:n=Dl,Dl=Et,a=os(),u=zl,zl=tu(t.stateNode.containerInfo),Gt(l,t,e),Lt(t),zl=u,Q&&On&&(Ai=!0),Q=a,Dl=n;break;case 12:Gt(l,t,e),Lt(t);break;case 31:Gt(l,t,e),Lt(t),n&4&&(l=t.updateQueue,l!==null&&(t.updateQueue=null,Bu(t,l)));break;case 13:Gt(l,t,e),Lt(t),t.child.flags&8192&&t.memoizedState!==null!=(a!==null&&a.memoizedState!==null)&&(Fi=el()),n&4&&(l=t.updateQueue,l!==null&&(t.updateQueue=null,Bu(t,l)));break;case 22:u=t.memoizedState!==null,i=a!==null&&a.memoizedState!==null;var c=Et,f=J,s=Dl;Et=c||u,Dl=s||u,J=f||i,Gt(l,t,e),J=f,Dl=s,Et=c,Lt(t),n&8192&&(l=t.stateNode,l._visibility=u?l._visibility&-2:l._visibility|1,!u||a===null||i||Et||J||(l=i||J,e=Et,a=J,Et=u||Et,J=l,me(t,2),Et=e,J=a),!u&&Dl||Qf(t,u)),n&4&&(l=t.updateQueue,l!==null&&(e=l.retryQueue,e!==null&&(l.retryQueue=null,Bu(t,e))));break;case 19:Gt(l,t,e),Lt(t),n&4&&(l=t.updateQueue,l!==null&&(t.updateQueue=null,Bu(t,l)));break;case 30:n&512&&(J||a===null||_t(a,a.return)),n=os(),u=On,i=(e&335544064)===e,c=t.memoizedProps,On=i&&ie(c.default,c.update)!=="none",Gt(l,t,e),Lt(t),i&&a!==null&&Q&&(t.flags|=4),On=u,Q=n;break;case 21:break;case 7:n&512&&(J||a===null||_t(a,a.return)),a&&a.stateNode!==null&&(a.stateNode._fragmentFiber=t);default:Gt(l,t,e),Lt(t)}}function Lt(t){var l=t.flags;if(l&2){try{for(var e,a=t.return;a!==null;){if(Om(a)){e=a;break}a=a.return}a=null;for(var n=t.return;n!==null;){if(ko(n)){var u=n.stateNode;a===null?a=[u]:a.push(u)}if(Jo(n))break;n=n.return}var i=a;if(e==null)throw Error(p(160));switch(e.tag){case 27:var c=e.stateNode,f=Xc(t);Ni(t,f,c,i);break;case 5:var s=e.stateNode;e.flags&32&&(Ka(s,""),e.flags&=-33);var v=Xc(t);Ni(t,v,s,i);break;case 3:case 4:var g=e.stateNode.containerInfo,r=Xc(t);qf(t,r,g,i);break;default:throw Error(p(161))}}catch(m){F(t,t.return,m)}t.flags&=-3}l&4096&&(t.flags&=-4097)}function Lm(t){if(t.subtreeFlags&1024)for(t=t.child;t!==null;){var l=t;Lm(l),l.tag===5&&l.flags&1024&&(l=l.stateNode,ln=!0,l.reset(),ln=!1),t=t.sibling}}function ba(t,l){if(l.subtreeFlags&9270)for(l=l.child;l!==null;)Xm(l,t),l=l.sibling;else Rm(l,!1)}function Xm(t,l){var e=t.alternate;if(e===null)Yf(t,!1);else switch(t.tag){case 3:if(Xf=Ul=!1,e0(),ba(l,t),!Ul&&!Ai){if(t=Hl,t!==null)for(var a=0;a<t.length;a+=3){e=t[a];var n=t[a+1];v1(e,t[a+2]),e=e.ownerDocument.documentElement,e!==null&&e.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group("+n+")"})}t=l.containerInfo,t=t.nodeType===9?t.documentElement:t.ownerDocument.documentElement,t!==null&&t.style.viewTransitionName===""&&(t.style.viewTransitionName="none",t.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group(root)"}),t.animate({width:[0,0],height:[0,0]},{duration:0,fill:"forwards",pseudoElement:"::view-transition"})),Xf=!0}Hl=null;break;case 5:ba(l,t);break;case 4:a=Ul,Ul=!1,ba(l,t),Ul&&(Ai=!0),Ul=a;break;case 22:t.memoizedState===null&&(e.memoizedState!==null?Yf(t,!1):ba(l,t));break;case 30:a=Ul,n=e0(),Ul=!1,ba(l,t),Ul&&(t.flags|=4);var u=t.memoizedProps,i=t.stateNode;l=te(u,i),i=te(e.memoizedProps,i);var c=ie(u.default,u.update);c==="none"?l=!1:(u=e.memoizedState,e.memoizedState=null,e=t.child,Kt=0,l=Wo(t,e,l,i,c,u,!0),Kt!==(u===null?0:u.length)&&(t.flags|=32)),(t.flags&4)!==0&&l?(Wa(t,t.memoizedProps.onUpdate),Hl=n):n!==null&&(n.push.apply(n,Hl),Hl=n),Ul=(t.flags&32)!==0?!0:a;break;default:ba(l,t)}}function Rl(t,l){if(l.subtreeFlags&8772)for(l=l.child;l!==null;)xm(t,l.alternate,l),l=l.sibling}function me(t,l){for(t=t.child;t!==null;){var e=t,a=l;switch(e.tag){case 0:case 11:case 14:case 15:Be(4,e,e.return),me(e,a);break;case 1:_t(e,e.return);var n=e.stateNode;typeof n.componentWillUnmount=="function"&&Am(e,e.return,n),me(e,a);break;case 27:(a&2)!==0&&w1(e.stateNode,e.type,e.memoizedProps);case 5:_t(e,e.return),e.tag!==5&&e.tag!==27||Yn(e),me(e,a);break;case 6:Yn(e);break;case 26:_t(e,e.return),n=e.stateNode,e.memoizedState!==null||n===null||J||n.parentNode.removeChild(n),me(e,a);break;case 22:e.memoizedState===null&&me(e,a);break;case 30:_t(e,e.return),me(e,a);break;case 7:_t(e,e.return);default:me(e,a)}t=t.sibling}}function Tl(t,l,e){for(e=(l.subtreeFlags&8772)!==0?e:e&-2,l=l.child;l!==null;){var a=l.alternate,n=t,u=l,i=u.flags,c=(e&1)!==0;switch(u.tag){case 0:case 11:case 15:Tl(n,u,e),du(4,u);break;case 1:if(Tl(n,u,e),a=u,n=a.stateNode,typeof n.componentDidMount=="function")try{n.componentDidMount()}catch(v){F(a,a.return,v)}if(a=u,n=a.updateQueue,n!==null){var f=a.stateNode;try{var s=n.shared.hiddenCallbacks;if(s!==null)for(n.shared.hiddenCallbacks=null,n=0;n<s.length;n++)Hd(s[n],f)}catch(v){F(a,a.return,v)}}c&&i&64&&_m(u),xl(u,u.return);break;case 27:(e&2)!==0&&Mm(u);case 5:u.tag!==5&&u.tag!==27||t0(u),Tl(n,u,e),c&&a===null&&i&4&&Bf(u),xl(u,u.return);break;case 6:t0(u);break;case 26:f=u.stateNode,u.memoizedState!==null||f===null||Et||co(tu(f.ownerDocument),u.type,f),Tl(n,u,e),c&&a===null&&i&4&&Bf(u),xl(u,u.return);break;case 12:Tl(n,u,e);break;case 31:Tl(n,u,e),c&&i&4&&Ym(n,u);break;case 13:Tl(n,u,e),c&&i&4&&jm(n,u);break;case 22:u.memoizedState===null&&Tl(n,u,e),xl(u,u.return);break;case 30:Tl(n,u,e),xl(u,u.return);break;case 7:xl(u,u.return);default:Tl(n,u,e)}l=l.sibling}}function Fo(t,l){var e=null;t!==null&&t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(e=t.memoizedState.cachePool.pool),t=null,l.memoizedState!==null&&l.memoizedState.cachePool!==null&&(t=l.memoizedState.cachePool.pool),t!==e&&(t!=null&&t.refCount++,e!=null&&ru(e))}function $o(t,l){t=null,l.alternate!==null&&(t=l.alternate.memoizedState.cache),l=l.memoizedState.cache,l!==t&&(l.refCount++,t!=null&&ru(t))}function rl(t,l,e,a){var n=(e&335544064)===e;if(l.subtreeFlags&(n?10262:10256))for(l=l.child;l!==null;)Qm(t,l,e,a),l=l.sibling;else n&&Um(l)}function Qm(t,l,e,a){var n=(e&335544064)===e;n&&l.alternate===null&&l.return!==null&&l.return.alternate!==null&&Pu(l);var u=l.flags;switch(l.tag){case 0:case 11:case 15:rl(t,l,e,a),u&2048&&du(9,l);break;case 1:rl(t,l,e,a);break;case 3:rl(t,l,e,a),n&&Xf&&(t=t.containerInfo,t=t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t,t.style.viewTransitionName==="root"&&(t.style.viewTransitionName=""),t=t.ownerDocument.documentElement,t!==null&&t.style.viewTransitionName==="none"&&(t.style.viewTransitionName="")),u&2048&&(u=null,l.alternate!==null&&(u=l.alternate.memoizedState.cache),l=l.memoizedState.cache,l!==u&&(l.refCount++,u!=null&&ru(u)));break;case 12:if(u&2048){rl(t,l,e,a),u=l.stateNode;try{var i=l.memoizedProps,c=i.id,f=i.onPostCommit;typeof f=="function"&&f(c,l.alternate===null?"mount":"update",u.passiveEffectDuration,-0)}catch(s){F(l,l.return,s)}}else rl(t,l,e,a);break;case 31:rl(t,l,e,a);break;case 13:rl(t,l,e,a);break;case 23:break;case 22:i=l.stateNode,c=l.alternate,l.memoizedState!==null?(n&&c!==null&&c.memoizedState===null&&Pu(c),i._visibility&2?rl(t,l,e,a):jn(t,l)):(n&&c!==null&&c.memoizedState!==null&&Pu(l),i._visibility&2?rl(t,l,e,a):(i._visibility|=2,Sa(t,l,e,a,(l.subtreeFlags&10256)!==0||!1))),u&2048&&Fo(c,l);break;case 24:rl(t,l,e,a),u&2048&&$o(l.alternate,l);break;case 30:n&&(u=l.alternate,u!==null&&(Xl(u.child,!0),Xl(l.child,!0))),rl(t,l,e,a);break;default:rl(t,l,e,a)}}function Sa(t,l,e,a,n){for(n=n&&((l.subtreeFlags&10256)!==0||!1),l=l.child;l!==null;){var u=t,i=l,c=e,f=a,s=i.flags;switch(i.tag){case 0:case 11:case 15:Sa(u,i,c,f,n),du(8,i);break;case 23:break;case 22:var v=i.stateNode;i.memoizedState!==null?v._visibility&2?Sa(u,i,c,f,n):jn(u,i):(v._visibility|=2,Sa(u,i,c,f,n)),n&&s&2048&&Fo(i.alternate,i);break;case 24:Sa(u,i,c,f,n),n&&s&2048&&$o(i.alternate,i);break;default:Sa(u,i,c,f,n)}l=l.sibling}}function jn(t,l){if(l.subtreeFlags&10256)for(l=l.child;l!==null;){var e=t,a=l,n=a.flags;switch(a.tag){case 22:jn(e,a),n&2048&&Fo(a.alternate,a);break;case 24:jn(e,a),n&2048&&$o(a.alternate,a);break;default:jn(e,a)}l=l.sibling}}var Ve=8192;function Le(t,l,e){if(t.subtreeFlags&Ve)for(t=t.child;t!==null;)Vm(t,l,e),t=t.sibling}function Vm(t,l,e){switch(t.tag){case 26:Le(t,l,e),t.flags&Ve&&(t.memoizedState!==null?zy(e,zl,t.memoizedState,t.memoizedProps):(t=t.stateNode,(l&335544128)===l&&M0(e,t)));break;case 5:Le(t,l,e),t.flags&Ve&&(t=t.stateNode,(l&335544128)===l&&M0(e,t));break;case 3:case 4:var a=zl;zl=tu(t.stateNode.containerInfo),Le(t,l,e),zl=a;break;case 22:t.memoizedState===null&&(a=t.alternate,a!==null&&a.memoizedState!==null?(a=Ve,Ve=16777216,Le(t,l,e),Ve=a):Le(t,l,e));break;case 30:if((t.flags&Ve)!==0&&(a=t.memoizedProps.name,a!=null&&a!=="auto")){var n=t.stateNode;n.paired=null,tl===null&&(tl=new Map),tl.set(a,n)}Le(t,l,e);break;default:Le(t,l,e)}}function Zm(t){var l=t.alternate;if(l!==null&&(t=l.child,t!==null)){l.child=null;do l=t.sibling,t.sibling=null,t=l;while(t!==null)}}function En(t){var l=t.deletions;if((t.flags&16)!==0){if(l!==null)for(var e=0;e<l.length;e++){var a=l[e];Tt=a,Jm(a,t)}Zm(t)}if(t.subtreeFlags&10256)for(t=t.child;t!==null;)Km(t),t=t.sibling}function Km(t){switch(t.tag){case 0:case 11:case 15:En(t),t.flags&2048&&Be(9,t,t.return);break;case 3:En(t);break;case 12:En(t);break;case 22:var l=t.stateNode;t.memoizedState!==null&&l._visibility&2&&(t.return===null||t.return.tag!==13)?(l._visibility&=-3,ti(t)):En(t);break;default:En(t)}}function ti(t){var l=t.deletions;if((t.flags&16)!==0){if(l!==null)for(var e=0;e<l.length;e++){var a=l[e];Tt=a,Jm(a,t)}Zm(t)}for(t=t.child;t!==null;){switch(l=t,l.tag){case 0:case 11:case 15:Be(8,l,l.return),ti(l);break;case 22:e=l.stateNode,e._visibility&2&&(e._visibility&=-3,ti(l));break;default:ti(l)}t=t.sibling}}function Jm(t,l){for(;Tt!==null;){var e=Tt;switch(e.tag){case 0:case 11:case 15:Be(8,e,l);break;case 23:case 22:if(e.memoizedState!==null&&e.memoizedState.cachePool!==null){var a=e.memoizedState.cachePool.pool;a!=null&&a.refCount++}break;case 24:ru(e.memoizedState.cache)}if(a=e.child,a!==null)a.return=e,Tt=a;else t:for(e=t;Tt!==null;){a=Tt;var n=a.sibling,u=a.return;if(Bm(a),a===e){Tt=null;break t}if(n!==null){n.return=u,Tt=n;break t}Tt=u}}}var Sg={getCacheForType:function(t){var l=Ot(ht),e=l.data.get(t);return e===void 0&&(e=t(),l.data.set(t,e)),e},cacheSignal:function(){return Ot(ht).controller.signal}},Eg=typeof WeakMap=="function"?WeakMap:Map,Z=0,P=null,G=null,L=0,k=0,$t=null,Se=!1,fn=!1,Io=!1,ne=0,rt=0,qe=0,$e=0,Oi=0,ll=0,ka=0,Gn=null,Zt=null,Zf=!1,Fi=0,km=0,Mi=1/0,Ci=null,Me=null,ct=0,Nl=null,ua=null,Ll=0,Kf=0,Jf=null,Wm=null,La=null,Xa=null,Qa=null,Ln=0,li=null;function ul(){return(Z&2)!==0&&L!==0?L&-L:D.T!==null?tr():P0()}function Fm(){if(ll===0)if((L&536870912)===0||q){var t=zu;zu<<=1,(zu&3932160)===0&&(zu=262144),ll=t}else ll=536870912;return t=Ut.current,t!==null&&(t.flags|=32),ll}function Wa(t,l){if(l!=null){var e=t.stateNode,a=e.ref;a===null&&(a=e.ref=y1(te(t.memoizedProps,e))),Xa===null&&(Xa=[]),Xa.push(l.bind(null,a))}}function kt(t,l,e){(t===P&&(k===2||k===9)||t.cancelPendingCommit!==null)&&(Fa(t,0),Ee(t,L,ll,!1)),cu(t,e),((Z&2)===0||t!==P)&&(t===P&&((Z&2)===0&&($e|=e),rt===4&&Ee(t,L,ll,!1)),Vl(t))}function $m(t,l,e){if((Z&6)!==0)throw Error(p(327));var a=!e&&(l&127)===0&&(l&t.expiredLanes)===0||iu(t,l),n=a?wg(t,l):Vc(t,l,!0),u=a;do{if(n===0){fn&&!a&&Ee(t,l,0,!1);break}else{if(e=t.current.alternate,u&&!Tg(e)){n=Vc(t,l,!1),u=!1;continue}if(n===2){if(u=l,t.errorRecoveryDisabledLanes&u)var i=0;else i=t.pendingLanes&-536870913,i=i!==0?i:i&536870912?536870912:0;if(i!==0){l=i;t:{var c=t;n=Gn;var f=c.current.memoizedState.isDehydrated;if(f&&(Fa(c,i).flags|=256),i=Vc(c,i,!1),i!==2&&i!==6){if(Io&&!f){c.errorRecoveryDisabledLanes|=u,$e|=u,n=4;break t}u=Zt,Zt=n,u!==null&&(Zt===null?Zt=u:Zt.push.apply(Zt,u))}n=i}if(u=!1,n!==2)continue}}if(n===1){Fa(t,0),Ee(t,l,0,!0);break}t:{switch(a=t,u=n,u){case 0:case 1:throw Error(p(345));case 4:if((l&4194048)!==l&&(l&62914560)!==l)break;case 6:Ee(a,l,ll,!Se);break t;case 2:Zt=null;break;case 3:case 5:break;default:throw Error(p(329))}if((l&62914560)===l&&(n=Fi+300-el(),10<n)){if(Ee(a,l,ll,!Se),Bi(a,0,!0)!==0)break t;Ll=l,a.timeoutHandle=er(n0.bind(null,a,e,Zt,Ci,Zf,l,ll,$e,ka,Se,u,"Throttled",-0,0),n);break t}n0(a,e,Zt,Ci,Zf,l,ll,$e,ka,Se,u,null,-0,0)}}break}while(!0);Vl(t)}function n0(t,l,e,a,n,u,i,c,f,s,v,g,r,m){t.timeoutHandle=-1;var E=l.subtreeFlags,S=(u&335544064)===u;if(g=null,(S||E&8192||(E&16785408)===16785408)&&(g={stylesheets:null,count:0,imgCount:0,imgBytes:0,suspenseyImages:[],waitingForImages:!0,waitingForViewTransition:!1,unsuspend:ql},tl=null,Vm(l,u,g),S&&(E=g,S=t.containerInfo,S=(S.nodeType===9?S:S.ownerDocument).__reactViewTransition,S!=null&&(E.count++,E.waitingForViewTransition=!0,E=lu.bind(E),S.finished.then(E,E))),E=(u&62914560)===u?Fi-el():(u&4194048)===u?km-el():0,E=wy(g,E),E!==null)){Ll=u,t.cancelPendingCommit=E(i0.bind(null,t,l,u,e,a,n,i,c,f,s,v,g,null,r,m)),Ee(t,u,i,!s);return}i0(t,l,u,e,a,n,i,c,f,s,v,g)}function Tg(t){for(var l=t;;){var e=l.tag;if((e===0||e===11||e===15)&&l.flags&16384&&(e=l.updateQueue,e!==null&&(e=e.stores,e!==null)))for(var a=0;a<e.length;a++){var n=e[a],u=n.getSnapshot;n=n.value;try{if(!il(u(),n))return!1}catch{return!1}}if(e=l.child,l.subtreeFlags&16384&&e!==null)e.return=l,l=e;else{if(l===t)break;for(;l.sibling===null;){if(l.return===null||l.return===t)return!0;l=l.return}l.sibling.return=l.return,l=l.sibling}}return!0}function Ee(t,l,e,a){l=k0(t,l),l&=~Oi,l&=~$e,t.suspendedLanes|=l,t.pingedLanes&=~l,a&&(t.warmLanes|=l),a=t.expirationTimes;for(var n=l;0<n;){var u=31-nl(n),i=1<<u;a[u]=-1,n&=~i}e!==0&&F0(t,e,l)}function $i(){return(Z&6)===0?(mu(0,!1),!1):!0}function Po(){if(G!==null){if(k===0)var t=G.return;else t=G,Fl=ra=null,Bo(t),Ya=null,kn=0,t=G;for(;t!==null;)Nm(t.alternate,t),t=t.return;G=null}}function Fa(t,l){var e=t.timeoutHandle;return e!==-1&&(t.timeoutHandle=-1,Vg(e)),e=t.cancelPendingCommit,e!==null&&(t.cancelPendingCommit=null,e()),Ll=0,Po(),P=t,G=e=$l(t.current,null),L=l,k=0,$t=null,Se=!1,fn=iu(t,l),Io=!1,ka=ll=Oi=$e=qe=rt=0,Zt=Gn=null,Zf=!1,ne=k0(t,l),Li(),e}function Im(t,l){H=null,D.H=Ti,l===un||l===Vi?(l=Ds(),k=3):l===Oo?(l=Ds(),k=4):k=l===Vo?8:l!==null&&typeof l=="object"&&typeof l.then=="function"?6:1,$t=l,G===null&&(rt=1,zi(t,vl(l,t.current)))}function Pm(){var t=Ut.current;return t===null?!0:(L&4194048)===L?Bt===null:(L&62914560)===L||(L&536870912)!==0?t===Bt:!1}function t1(){var t=D.H;return D.H=Ti,t===null?Ti:t}function l1(){var t=D.A;return D.A=Sg,t}function Di(){rt=4,Se||(L&4194048)!==L&&Ut.current!==null||(fn=!0),(qe&134217727)===0&&($e&134217727)===0||P===null||Ee(P,L,ll,!1)}function Vc(t,l,e){var a=Z;Z|=2;var n=t1(),u=l1();(P!==t||L!==l)&&(Ci=null,Fa(t,l)),l=!1;var i=rt;t:do try{if(k!==0&&G!==null){var c=G,f=$t;switch(k){case 8:Po(),i=6;break t;case 3:case 2:case 9:case 6:Ut.current===null&&(l=!0);var s=k;if(k=0,$t=null,Ra(t,c,f,s),e&&fn){i=0;break t}break;default:s=k,k=0,$t=null,Ra(t,c,f,s)}}zg(),i=rt;break}catch(v){Im(t,v)}while(!0);return l&&t.shellSuspendCounter++,Fl=ra=null,Z=a,D.H=n,D.A=u,G===null&&(P=null,L=0,Li()),i}function zg(){for(;G!==null;)e1(G)}function wg(t,l){var e=Z;Z|=2;var a=t1(),n=l1();P!==t||L!==l?(Ci=null,Mi=el()+500,Fa(t,l)):fn=iu(t,l);t:do try{if(k!==0&&G!==null){l=G;var u=$t;l:switch(k){case 1:k=0,$t=null,Ra(t,l,u,1);break;case 2:case 9:if(Cs(u)){k=0,$t=null,u0(l);break}l=function(){k!==2&&k!==9||P!==t||(k=7),Vl(t)},u.then(l,l);break t;case 3:k=7;break t;case 4:k=5;break t;case 7:Cs(u)?(k=0,$t=null,u0(l)):(k=0,$t=null,Ra(t,l,u,7));break;case 5:var i=null;switch(G.tag){case 26:i=G.memoizedState;case 5:case 27:var c=G;if(i?A1(i):c.stateNode.complete){k=0,$t=null;var f=c.sibling;if(f!==null)G=f;else{var s=c.return;s!==null?(G=s,Ii(s)):G=null}break l}}k=0,$t=null,Ra(t,l,u,5);break;case 6:k=0,$t=null,Ra(t,l,u,6);break;case 8:Po(),rt=6;break t;default:throw Error(p(462))}}Ng();break}catch(v){Im(t,v)}while(!0);return Fl=ra=null,D.H=a,D.A=n,Z=e,G!==null?0:(P=null,L=0,Li(),rt)}function Ng(){for(;G!==null&&!Xh();)e1(G)}function e1(t){var l=wm(t.alternate,t,ne);t.memoizedProps=t.pendingProps,l===null?Ii(t):G=l}function u0(t){var l=t,e=l.alternate;switch(l.tag){case 15:case 0:l=Js(e,l,l.pendingProps,l.type,void 0,L);break;case 11:l=Js(e,l,l.pendingProps,l.type.render,l.ref,L);break;case 5:Bo(l);var a=l;a===wt&&(q?(vi(a),a.tag===5&&a.stateNode!=null&&(at=a.stateNode)):(vi(a),q=!0));default:Nm(e,l),l=G=_d(l,ne),l=wm(e,l,ne)}t.memoizedProps=t.pendingProps,l===null?Ii(t):G=l}function Ra(t,l,e,a){Fl=ra=null,Bo(l),Ya=null,kn=0;var n=l.return;try{if(dg(t,n,l,e,L)){rt=1,zi(t,vl(e,t.current)),G=null;return}}catch(u){if(n!==null)throw G=n,u;rt=1,zi(t,vl(e,t.current)),G=null;return}l.flags&32768?(q||a===1?t=!0:fn||(L&536870912)!==0?t=!1:(Se=t=!0,(a===2||a===9||a===3||a===6)&&(a=Ut.current,a!==null&&a.tag===13&&(a.flags|=16384))),a1(l,t)):Ii(l)}function Ii(t){var l=t;do{if((l.flags&32768)!==0){a1(l,Se);return}t=l.return;var e=gg(l.alternate,l,ne);if(e!==null){G=e;return}if(l=l.sibling,l!==null){G=l;return}G=l=t}while(l!==null);rt===0&&(rt=5)}function a1(t,l){do{var e=yg(t.alternate,t);if(e!==null){e.flags&=32767,G=e;return}if(e=t.return,e!==null&&(e.flags|=32768,e.subtreeFlags=0,e.deletions=null),!l&&(t=t.sibling,t!==null)){G=t;return}G=t=e}while(t!==null);rt=6,G=null}function i0(t,l,e,a,n,u,i,c,f,s,v,g){t.cancelPendingCommit=null;do Pi();while(ct!==0);if((Z&6)!==0)throw Error(p(327));if(l!==null){if(l===t.current)throw Error(p(177));t===P&&(G=P=null,L=0),ua=l,Nl=t,Ll=e,Jf=n,Wm=a,_g(t,l,e,i,c,f,g)}}function _g(t,l,e,a,n,u,i){var c=l.lanes|l.childLanes;if(Kf=c,c|=To,Ih(t,e,c,a,n,u),Xa=null,(e&335544064)===e?(Qa=tg(t),a=10262):(Qa=null,a=10256),(l.subtreeFlags&a)!==0||(l.flags&a)!==0?(t.callbackNode=null,t.callbackPriority=0,Ug(ri,function(){return $f(),null})):(t.callbackNode=null,t.callbackPriority=0),_i=!1,a=(l.flags&13878)!==0,(l.subtreeFlags&13878)!==0||a){a=D.T,D.T=null,n=K.p,K.p=2,u=Z,Z|=4;try{bg(t,l,e)}finally{Z=u,K.p=n,D.T=a}}ct=1,_i?La=Fg(i,t.containerInfo,Qa,kf,Wf,Og,Ff,$f,Ag,null,null):(kf(),Wf(),Ff())}function Ag(t){if(ct!==0){var l=Nl.onRecoverableError;l(t,{componentStack:null})}}function Og(){ct===3&&(ct=0,Xm(ua,Nl),ct=4)}function kf(){if(ct===1){ct=0;var t=Nl,l=ua,e=Ll,a=(l.flags&13878)!==0;if((l.subtreeFlags&13878)!==0||a){a=D.T,D.T=null;var n=K.p;K.p=2;var u=Z;Z|=4;try{On=Ai=!1,Gm(l,t,e),e=lo;var i=bd(t.containerInfo),c=e.focusedElem,f=e.selectionRange;if(i!==c&&c&&c.ownerDocument&&yd(c.ownerDocument.documentElement,c)){if(f!==null&&Eo(c)){var s=f.start,v=f.end;if(v===void 0&&(v=s),"selectionStart"in c)c.selectionStart=s,c.selectionEnd=Math.min(v,c.value.length);else{var g=c.ownerDocument||document,r=g&&g.defaultView||window;if(r.getSelection){var m=r.getSelection(),E=c.textContent.length,S=Math.min(f.start,E),M=f.end===void 0?S:Math.min(f.end,E);!m.extend&&S>M&&(i=M,M=S,S=i);var d=Ts(c,S),o=Ts(c,M);if(d&&o&&(m.rangeCount!==1||m.anchorNode!==d.node||m.anchorOffset!==d.offset||m.focusNode!==o.node||m.focusOffset!==o.offset)){var h=g.createRange();h.setStart(d.node,d.offset),m.removeAllRanges(),S>M?(m.addRange(h),m.extend(o.node,o.offset)):(h.setEnd(o.node,o.offset),m.addRange(h))}}}}for(g=[],m=c;m=m.parentNode;)m.nodeType===1&&g.push({element:m,left:m.scrollLeft,top:m.scrollTop});for(typeof c.focus=="function"&&c.focus(),c=0;c<g.length;c++){var y=g[c];y.element.scrollLeft=y.left,y.element.scrollTop=y.top}}ln=!!to,lo=to=null}finally{Z=u,K.p=n,D.T=a}}t.current=l,ct=2}}function Wf(){if(ct===2){ct=0;var t=Nl,l=ua,e=(l.flags&8772)!==0;if((l.subtreeFlags&8772)!==0||e){e=D.T,D.T=null;var a=K.p;K.p=2;var n=Z;Z|=4;try{xm(t,l.alternate,l)}finally{Z=n,K.p=a,D.T=e}}ct=3}}function Ff(){if(ct===4||ct===3){ct=0;var t=La;La=null,Qh();var l=Nl,e=ua,a=Ll,n=Wm,u=(a&335544064)===a?10262:10256;if((e.subtreeFlags&u)!==0||(e.flags&u)!==0?ct=5:(ct=0,ua=Nl=null,n1(l,l.pendingLanes)),u=l.pendingLanes,u===0&&(Me=null),vo(a),e=e.stateNode,al&&typeof al.onCommitFiberRoot=="function")try{al.onCommitFiberRoot(uu,e,void 0,(e.current.flags&128)===128)}catch{}if(n!==null){e=D.T,u=K.p,K.p=2,D.T=null;try{for(var i=l.onRecoverableError,c=0;c<n.length;c++){var f=n[c];i(f.value,{componentStack:f.stack})}}finally{D.T=e,K.p=u}}if(n=Xa,i=Qa,Qa=null,n!==null&&(Xa=null,i===null&&(i=[]),t!==null))for(f=0;f<n.length;f++)e=(0,n[f])(i),e!==void 0&&t.finished.finally(e);(Ll&3)!==0&&Pi(),Vl(l),u=l.pendingLanes,(a&261930)!==0&&(u&42)!==0?l===li?Ln++:(Ln=0,li=l):(Ln=0,li=null),mu(0,!1)}}function n1(t,l){(t.pooledCacheLanes&=l)===0&&(l=t.pooledCache,l!=null&&(t.pooledCache=null,ru(l)))}function Pi(){return La!==null&&(La.skipTransition(),La=null),kf(),Wf(),Ff(),$f()}function $f(){if(ct!==5)return!1;var t=Nl,l=Kf;Kf=0;var e=vo(Ll),a=D.T,n=K.p;try{K.p=32>e?32:e,D.T=null,e=Jf,Jf=null;var u=Nl,i=Ll;if(ct=0,ua=Nl=null,Ll=0,(Z&6)!==0)throw Error(p(331));var c=Z;if(Z|=4,Km(u.current),Qm(u,u.current,i,e),Z=c,mu(0,!1),al&&typeof al.onPostCommitFiberRoot=="function")try{al.onPostCommitFiberRoot(uu,u)}catch{}return!0}finally{K.p=n,D.T=a,n1(t,l)}}function c0(t,l,e){l=vl(e,l),l=Cf(t.stateNode,l,2),t=_e(t,l,2),t!==null&&(cu(t,2),Vl(t))}function F(t,l,e){if(t.tag===3)c0(t,t,e);else for(;l!==null;){if(l.tag===3){c0(l,t,e);break}else if(l.tag===1){var a=l.stateNode;if(typeof l.type.getDerivedStateFromError=="function"||typeof a.componentDidCatch=="function"&&(Me===null||!Me.has(a))){t=vl(e,t),e=pm(2),a=_e(l,e,2),a!==null&&(Sm(e,a,l,t),cu(a,2),Vl(a));break}}l=l.return}}function Zc(t,l,e){var a=t.pingCache;if(a===null){a=t.pingCache=new Eg;var n=new Set;a.set(l,n)}else n=a.get(l),n===void 0&&(n=new Set,a.set(l,n));n.has(e)||(Io=!0,n.add(e),t=Mg.bind(null,t,l,e),l.then(t,t))}function Mg(t,l,e){var a=t.pingCache;a!==null&&a.delete(l),t.pingedLanes|=t.suspendedLanes&e,t.warmLanes&=~e,P===t&&(L&e)===e&&((rt===4||rt===3&&(L&62914560)===L&&300>el()-Fi)&&(Z&2)===0?Fa(t,0):Oi|=e,ka===L&&(ka=0)),Vl(t)}function u1(t,l){l===0&&(l=W0()),t=oa(t,l),t!==null&&(cu(t,l),Vl(t))}function Cg(t){var l=t.memoizedState,e=0;l!==null&&(e=l.retryLane),u1(t,e)}function Dg(t,l){var e=0;switch(t.tag){case 31:case 13:var a=t.stateNode,n=t.memoizedState;n!==null&&(e=n.retryLane);break;case 19:a=t.stateNode;break;case 22:a=t.stateNode._retryCache;break;default:throw Error(p(314))}a!==null&&a.delete(l),u1(t,e)}function Ug(t,l){return mo(t,l)}var $a=null,Ea=null,If=!1,Ui=!1,Kc=!1,Te=0;function Vl(t){t!==Ea&&t.next===null&&(Ea===null?$a=Ea=t:Ea=Ea.next=t),Ui=!0,If||(If=!0,xg())}function mu(t,l){if(!Kc&&Ui){Kc=!0;do for(var e=!1,a=$a;a!==null;){if(!l)if(t!==0){var n=a.pendingLanes;if(n===0)var u=0;else{var i=a.suspendedLanes,c=a.pingedLanes;u=(1<<31-nl(42|t)+1)-1,u&=n&~(i&~c),u=u&201326741?u&201326741|1:u?u|2:0}u!==0&&(e=!0,f0(a,u))}else u=L,u=Bi(a,a===P?u:0,a.cancelPendingCommit!==null||a.timeoutHandle!==-1),(u&3)===0||iu(a,u)||(e=!0,f0(a,u));a=a.next}while(e);Kc=!1}}function Rg(){i1()}function i1(){Ui=If=!1;var t=0;Te!==0&&Qg()&&(t=Te);for(var l=el(),e=null,a=$a;a!==null;){var n=a.next,u=c1(a,l);u===0?(a.next=null,e===null?$a=n:e.next=n,n===null&&(Ea=e)):(e=a,(t!==0||(u&3)!==0)&&(Ui=!0)),a=n}ct!==0&&ct!==5||mu(t,!1),Te!==0&&(Te=0)}function c1(t,l){for(var e=t.suspendedLanes,a=t.pingedLanes,n=t.expirationTimes,u=t.pendingLanes&-62914561;0<u;){var i=31-nl(u),c=1<<i,f=n[i];f===-1?((c&e)===0||(c&a)!==0)&&(n[i]=$h(c,l)):f<=l&&(t.expiredLanes|=c),u&=~c}if(l=P,e=L,e=Bi(t,t===l?e:0,t.cancelPendingCommit!==null||t.timeoutHandle!==-1),a=t.callbackNode,e===0||t===l&&(k===2||k===9)||t.cancelPendingCommit!==null)return a!==null&&a!==null&&wc(a),t.callbackNode=null,t.callbackPriority=0;if((e&3)===0||iu(t,e)){if(l=e&-e,l===t.callbackPriority)return l;switch(a!==null&&wc(a),vo(e)){case 2:case 8:e=K0;break;case 32:e=ri;break;case 268435456:e=J0;break;default:e=ri}return a=f1.bind(null,t),e=mo(e,a),t.callbackPriority=l,t.callbackNode=e,l}return a!==null&&a!==null&&wc(a),t.callbackPriority=2,t.callbackNode=null,2}function f1(t,l){if(ct!==0&&ct!==5)return t.callbackNode=null,t.callbackPriority=0,null;var e=t.callbackNode;if(Pi()&&t.callbackNode!==e)return null;var a=L;return a=Bi(t,t===P?a:0,t.cancelPendingCommit!==null||t.timeoutHandle!==-1),a===0?null:($m(t,a,l),c1(t,el()),t.callbackNode!=null&&t.callbackNode===e?f1.bind(null,t):null)}function f0(t,l){if(Pi())return null;$m(t,l,!0)}function xg(){Zg(function(){(Z&6)!==0?mo(Z0,Rg):i1()})}function tr(){if(Te===0){var t=la;t===0&&(t=Tu,Tu<<=1,(Tu&261888)===0&&(Tu=256)),Te=t}return Te}function o0(t){return t==null||typeof t=="symbol"||typeof t=="boolean"?null:typeof t=="function"?t:Qu(t)}function Hg(t,l,e,a,n){if(l==="submit"&&e&&e.stateNode===n){var u=o0((n[Ft]||null).action),i=a.submitter;i&&(l=(l=i[Ft]||null)?o0(l.formAction):i.getAttribute("formAction"),l!==null&&(u=l,i=null));var c=new Yi("action","action",null,a,n);t.push({event:c,listeners:[{instance:null,listener:function(){if(a.defaultPrevented){if(Te!==0){var f=new FormData(n,i);Of(e,{pending:!0,data:f,method:n.method,action:u},null,f)}}else typeof u=="function"&&(c.preventDefault(),f=new FormData(n,i),Of(e,{pending:!0,data:f,method:n.method,action:u},u,f))},currentTarget:n}]})}}for(qu=0;qu<yf.length;qu++)Yu=yf[qu],r0=Yu.toLowerCase(),s0=Yu[0].toUpperCase()+Yu.slice(1),_l(r0,"on"+s0);var Yu,r0,s0,qu;_l(Sd,"onAnimationEnd");_l(Ed,"onAnimationIteration");_l(Td,"onAnimationStart");_l("dblclick","onDoubleClick");_l("focusin","onFocus");_l("focusout","onBlur");_l(Kv,"onTransitionRun");_l(Jv,"onTransitionStart");_l(kv,"onTransitionCancel");_l(zd,"onTransitionEnd");Za("onMouseEnter",["mouseout","mouseover"]);Za("onMouseLeave",["mouseout","mouseover"]);Za("onPointerEnter",["pointerout","pointerover"]);Za("onPointerLeave",["pointerout","pointerover"]);ca("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));ca("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));ca("onBeforeInput",["compositionend","keypress","textInput","paste"]);ca("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));ca("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));ca("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var $n="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Bg=new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat($n));function o1(t,l){l=(l&4)!==0;for(var e=0;e<t.length;e++){var a=t[e],n=a.event;a=a.listeners;t:{var u=void 0;if(l)for(var i=a.length-1;0<=i;i--){var c=a[i],f=c.instance,s=c.currentTarget;if(c=c.listener,f!==u&&n.isPropagationStopped())break t;u=c,n.currentTarget=s;try{u(n)}catch(v){di(v)}n.currentTarget=null,u=f}else for(i=0;i<a.length;i++){if(c=a[i],f=c.instance,s=c.currentTarget,c=c.listener,f!==u&&n.isPropagationStopped())break t;u=c,n.currentTarget=s;try{u(n)}catch(v){di(v)}n.currentTarget=null,u=f}}}}function j(t,l){var e=l[us];e===void 0&&(e=l[us]=new Set);var a=t+"__bubble";e.has(a)||(r1(l,t,2,!1),e.add(a))}function Jc(t,l,e){var a=0;l&&(a|=4),r1(e,t,a,l)}var ju="_reactListening"+Math.random().toString(36).slice(2);function lr(t){if(!t[ju]){t[ju]=!0,ld.forEach(function(e){e!=="selectionchange"&&(Bg.has(e)||Jc(e,!1,t),Jc(e,!0,t))});var l=t.nodeType===9?t:t.ownerDocument;l===null||l[ju]||(l[ju]=!0,Jc("selectionchange",!1,l))}}function r1(t,l,e,a){switch(x1(l)){case 2:var n=Oy;break;case 8:n=My;break;default:n=fr}e=n.bind(null,l,e,t),n=void 0,!mf||l!=="touchstart"&&l!=="touchmove"&&l!=="wheel"||(n=!0),a?n!==void 0?t.addEventListener(l,e,{capture:!0,passive:n}):t.addEventListener(l,e,!0):n!==void 0?t.addEventListener(l,e,{passive:n}):t.addEventListener(l,e,!1)}function kc(t,l,e,a,n){var u=a;if((l&1)===0&&(l&2)===0&&a!==null)t:for(;;){if(a===null)return;var i=a.tag;if(i===3||i===4){var c=a.stateNode.containerInfo;if(c===n)break;if(i===4)for(i=a.return;i!==null;){var f=i.tag;if((f===3||f===4)&&i.stateNode.containerInfo===n)return;i=i.return}for(;c!==null;){if(i=Ze(c),i===null)return;if(f=i.tag,f===5||f===6||f===26||f===27){a=u=i;continue t}c=c.parentNode}}a=a.return}od(function(){var s=u,v=yo(e),g=[];t:{var r=wd.get(t);if(r!==void 0){var m=Yi,E=t;switch(t){case"keypress":if(Zu(e)===0)break t;case"keydown":case"keyup":m=Tv;break;case"focusin":E="focus",m=Cc;break;case"focusout":E="blur",m=Cc;break;case"beforeblur":case"afterblur":m=Cc;break;case"click":if(e.button===2)break t;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":m=ms;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":m=rv;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":m=Av;break;case Sd:case Ed:case Td:m=mv;break;case zd:m=Mv;break;case"scroll":case"scrollend":m=fv;break;case"wheel":m=Dv;break;case"copy":case"cut":case"paste":m=vv;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":m=vs;break;case"submit":m=Nv;break;case"toggle":case"beforetoggle":m=Rv}var S=(l&4)!==0,M=!S&&(t==="scroll"||t==="scrollend"),d=S?r!==null?r+"Capture":null:r;S=[];for(var o=s,h;o!==null;){var y=o;if(h=y.stateNode,y=y.tag,y!==5&&y!==26&&y!==27||h===null||d===null||(y=Qn(o,d),y!=null&&S.push(In(o,y,h))),M)break;o=o.return}0<S.length&&(r=new m(r,E,null,e,v),g.push({event:r,listeners:S}))}}if((l&7)===0){t:{if(m=t==="mouseover"||t==="pointerover",r=t==="mouseout"||t==="pointerout",m&&e!==df&&(E=e.relatedTarget||e.fromElement)&&(Ze(E)||E[an]))break t;(r||m)&&(E=v.window===v?v:(m=v.ownerDocument)?m.defaultView||m.parentWindow:window,r?(m=e.relatedTarget||e.toElement,r=s,m=m?Ze(m):null,m!==null&&(M=nu(m),S=m.tag,m!==M||S!==5&&S!==27&&S!==6)&&(m=null)):(r=null,m=s),r!==m&&(S=ms,y="onMouseLeave",d="onMouseEnter",o="mouse",(t==="pointerout"||t==="pointerover")&&(S=vs,y="onPointerLeave",d="onPointerEnter",o="pointer"),M=r==null?E:_n(r),h=m==null?E:_n(m),E=new S(y,o+"leave",r,e,v),E.target=M,E.relatedTarget=h,y=null,Ze(v)===s&&(S=new S(d,o+"enter",m,e,v),S.target=h,S.relatedTarget=M,y=S),M=y,S=r&&m?Pc(r,m,qg):null,r!==null&&d0(g,E,r,S,!1),m!==null&&M!==null&&d0(g,M,m,S,!0)))}t:{if(r=s?_n(s):window,m=r.nodeName&&r.nodeName.toLowerCase(),m==="select"||m==="input"&&r.type==="file")var z=ps;else if(bs(r))if(vd)z=Qv;else{z=Lv;var R=Gv}else m=r.nodeName,!m||m.toLowerCase()!=="input"||r.type!=="checkbox"&&r.type!=="radio"?s&&go(s.elementType)&&(z=ps):z=Xv;if(z&&(z=z(t,s))){hd(g,z,e,v);break t}R&&R(t,r,s)}switch(R=s?_n(s):window,t){case"focusin":(bs(R)||R.contentEditable==="true")&&(Aa=R,vf=s,Dn=null);break;case"focusout":Dn=vf=Aa=null;break;case"mousedown":gf=!0;break;case"contextmenu":case"mouseup":case"dragend":gf=!1,zs(g,e,v);break;case"selectionchange":if(Zv)break;case"keydown":case"keyup":zs(g,e,v)}var N;if(So)t:{switch(t){case"compositionstart":var O="onCompositionStart";break t;case"compositionend":O="onCompositionEnd";break t;case"compositionupdate":O="onCompositionUpdate";break t}O=void 0}else _a?dd(t,e)&&(O="onCompositionEnd"):t==="keydown"&&e.keyCode===229&&(O="onCompositionStart");O&&(sd&&e.locale!=="ko"&&(_a||O!=="onCompositionStart"?O==="onCompositionEnd"&&_a&&(N=rd()):(be=v,bo="value"in be?be.value:be.textContent,_a=!0)),R=Ri(s,O),0<R.length&&(O=new hs(O,t,null,e,v),g.push({event:O,listeners:R}),N?O.data=N:(N=md(e),N!==null&&(O.data=N)))),(N=Hv?Bv(t,e):qv(t,e))&&(O=Ri(s,"onBeforeInput"),0<O.length&&(R=new hs("onBeforeInput","beforeinput",null,e,v),g.push({event:R,listeners:O}),R.data=N)),Hg(g,t,s,e,v)}o1(g,l)})}function In(t,l,e){return{instance:t,listener:l,currentTarget:e}}function Ri(t,l){for(var e=l+"Capture",a=[];t!==null;){var n=t,u=n.stateNode;if(n=n.tag,n!==5&&n!==26&&n!==27||u===null||(n=Qn(t,e),n!=null&&a.unshift(In(t,n,u)),n=Qn(t,l),n!=null&&a.push(In(t,n,u))),t.tag===3)return a;t=t.return}return[]}function qg(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5&&t.tag!==27);return t||null}function d0(t,l,e,a,n){for(var u=l._reactName,i=[];e!==null&&e!==a;){var c=e,f=c.alternate,s=c.stateNode;if(c=c.tag,f!==null&&f===a)break;c!==5&&c!==26&&c!==27||s===null||(f=s,n?(s=Qn(e,u),s!=null&&i.unshift(In(e,s,f))):n||(s=Qn(e,u),s!=null&&i.push(In(e,s,f)))),e=e.return}i.length!==0&&t.push({event:l,listeners:i})}var Yg=/\r\n?/g,jg=/\u0000|\uFFFD/g;function m0(t){return(typeof t=="string"?t:""+t).replace(Yg,`
`).replace(jg,"")}function s1(t,l){return l=m0(l),m0(t)===l}function W(t,l,e,a,n,u){switch(e){case"children":if(typeof a=="string")l==="body"||l==="textarea"&&a===""||Ka(t,a);else if(typeof a=="number"||typeof a=="bigint")l!=="body"&&Ka(t,""+a);else return;break;case"className":Nu(t,"class",a);break;case"tabIndex":Nu(t,"tabindex",a);break;case"dir":case"role":case"viewBox":case"width":case"height":Nu(t,e,a);break;case"style":fd(t,a,u);return;case"data":if(l!=="object"){Nu(t,"data",a);break}case"src":case"href":if(a===""&&(l!=="a"||e!=="href")){t.removeAttribute(e);break}if(a==null||typeof a=="function"||typeof a=="symbol"||typeof a=="boolean"){t.removeAttribute(e);break}a=Qu(a),t.setAttribute(e,a);break;case"action":case"formAction":if(typeof a=="function"){t.setAttribute(e,"javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");break}else typeof u=="function"&&(e==="formAction"?(l!=="input"&&W(t,l,"name",n.name,n,null),W(t,l,"formEncType",n.formEncType,n,null),W(t,l,"formMethod",n.formMethod,n,null),W(t,l,"formTarget",n.formTarget,n,null)):(W(t,l,"encType",n.encType,n,null),W(t,l,"method",n.method,n,null),W(t,l,"target",n.target,n,null)));if(a==null||typeof a=="symbol"||typeof a=="boolean"){t.removeAttribute(e);break}a=Qu(a),t.setAttribute(e,a);break;case"onClick":a!=null&&(t.onclick=ql);return;case"onScroll":a!=null&&j("scroll",t);return;case"onScrollEnd":a!=null&&j("scrollend",t);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(p(61));if(e=a.__html,e!=null){if(n.children!=null)throw Error(p(60));u?.__html!==e&&(t.innerHTML=e)}}break;case"multiple":t.multiple=a&&typeof a!="function"&&typeof a!="symbol";break;case"muted":t.muted=a&&typeof a!="function"&&typeof a!="symbol";break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"defaultValue":case"defaultChecked":case"innerHTML":case"ref":break;case"autoFocus":break;case"xlinkHref":if(a==null||typeof a=="function"||typeof a=="boolean"||typeof a=="symbol"){t.removeAttribute("xlink:href");break}e=Qu(a),t.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",e);break;case"contentEditable":case"spellCheck":case"draggable":case"value":case"autoReverse":case"externalResourcesRequired":case"focusable":case"preserveAlpha":a!=null&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(e,a):t.removeAttribute(e);break;case"inert":case"allowFullScreen":case"async":case"autoPlay":case"controls":case"credentialless":case"default":case"defer":case"disabled":case"disablePictureInPicture":case"disableRemotePlayback":case"formNoValidate":case"hidden":case"loop":case"noModule":case"noValidate":case"open":case"playsInline":case"readOnly":case"required":case"reversed":case"scoped":case"seamless":case"itemScope":a&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(e,""):t.removeAttribute(e);break;case"capture":case"download":a===!0?t.setAttribute(e,""):a!==!1&&a!=null&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(e,a):t.removeAttribute(e);break;case"cols":case"rows":case"size":case"span":a!=null&&typeof a!="function"&&typeof a!="symbol"&&!isNaN(a)&&1<=a?t.setAttribute(e,a):t.removeAttribute(e);break;case"rowSpan":case"start":a==null||typeof a=="function"||typeof a=="symbol"||isNaN(a)?t.removeAttribute(e):t.setAttribute(e,a);break;case"popover":j("beforetoggle",t),j("toggle",t),Xu(t,"popover",a);break;case"xlinkActuate":Jl(t,"http://www.w3.org/1999/xlink","xlink:actuate",a);break;case"xlinkArcrole":Jl(t,"http://www.w3.org/1999/xlink","xlink:arcrole",a);break;case"xlinkRole":Jl(t,"http://www.w3.org/1999/xlink","xlink:role",a);break;case"xlinkShow":Jl(t,"http://www.w3.org/1999/xlink","xlink:show",a);break;case"xlinkTitle":Jl(t,"http://www.w3.org/1999/xlink","xlink:title",a);break;case"xlinkType":Jl(t,"http://www.w3.org/1999/xlink","xlink:type",a);break;case"xmlBase":Jl(t,"http://www.w3.org/XML/1998/namespace","xml:base",a);break;case"xmlLang":Jl(t,"http://www.w3.org/XML/1998/namespace","xml:lang",a);break;case"xmlSpace":Jl(t,"http://www.w3.org/XML/1998/namespace","xml:space",a);break;case"is":Xu(t,"is",a);break;case"innerText":case"textContent":return;default:if(!(2<e.length)||e[0]!=="o"&&e[0]!=="O"||e[1]!=="n"&&e[1]!=="N")e=iv.get(e)||e,Xu(t,e,a);else return}Q=!0}function Pf(t,l,e,a,n,u){switch(e){case"style":fd(t,a,u);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(p(61));if(e=a.__html,e!=null){if(n.children!=null)throw Error(p(60));u?.__html!==e&&(t.innerHTML=e)}}break;case"children":if(typeof a=="string")Ka(t,a);else if(typeof a=="number"||typeof a=="bigint")Ka(t,""+a);else return;break;case"onScroll":a!=null&&j("scroll",t);return;case"onScrollEnd":a!=null&&j("scrollend",t);return;case"onClick":a!=null&&(t.onclick=ql);return;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"innerHTML":case"ref":return;case"innerText":case"textContent":return;default:if(!ed.hasOwnProperty(e))t:{if(e[0]==="o"&&e[1]==="n"&&(n=e.endsWith("Capture"),u=e.slice(2,n?e.length-7:void 0),l=t[Ft]||null,l=l!=null?l[e]:null,typeof l=="function"&&t.removeEventListener(u,l,n),typeof a=="function")){typeof l!="function"&&l!==null&&(e in t?t[e]=null:t.hasAttribute(e)&&t.removeAttribute(e)),t.addEventListener(u,a,n);break t}Q=!0,e in t?t[e]=a:a===!0?t.setAttribute(e,""):Xu(t,e,a)}return}Q=!0}function Dt(t,l,e){switch(l){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"img":j("error",t),j("load",t);var a=!1,n=!1,u;for(u in e)if(e.hasOwnProperty(u)){var i=e[u];if(i!=null)switch(u){case"src":a=!0;break;case"srcSet":n=!0;break;case"children":case"dangerouslySetInnerHTML":throw Error(p(137,l));default:W(t,l,u,i,e,null)}}n&&W(t,l,"srcSet",e.srcSet,e,null),a&&W(t,l,"src",e.src,e,null);return;case"input":j("invalid",t);var c=u=i=n=null,f=null,s=null;for(a in e)if(e.hasOwnProperty(a)){var v=e[a];if(v!=null)switch(a){case"name":n=v;break;case"type":i=v;break;case"checked":f=v;break;case"defaultChecked":s=v;break;case"value":u=v;break;case"defaultValue":c=v;break;case"children":case"dangerouslySetInnerHTML":if(v!=null)throw Error(p(137,l));break;default:W(t,l,a,v,e,null)}}ud(t,u,c,f,s,i,n,!1);return;case"select":j("invalid",t),a=i=u=null;for(n in e)if(e.hasOwnProperty(n)&&(c=e[n],c!=null))switch(n){case"value":u=c;break;case"defaultValue":i=c;break;case"multiple":a=c;default:W(t,l,n,c,e,null)}l=u,e=i,t.multiple=!!a,l!=null?Ha(t,!!a,l,!1):e!=null&&Ha(t,!!a,e,!0);return;case"textarea":j("invalid",t),u=n=a=null;for(i in e)if(e.hasOwnProperty(i)&&(c=e[i],c!=null))switch(i){case"value":a=c;break;case"defaultValue":n=c;break;case"children":u=c;break;case"dangerouslySetInnerHTML":if(c!=null)throw Error(p(91));break;default:W(t,l,i,c,e,null)}cd(t,a,n,u);return;case"option":for(f in e)e.hasOwnProperty(f)&&(a=e[f],a!=null)&&(f==="selected"?t.selected=a&&typeof a!="function"&&typeof a!="symbol":W(t,l,f,a,e,null));return;case"dialog":j("beforetoggle",t),j("toggle",t),j("cancel",t),j("close",t);break;case"iframe":case"object":j("load",t);break;case"video":case"audio":for(a=0;a<$n.length;a++)j($n[a],t);break;case"image":j("error",t),j("load",t);break;case"details":j("toggle",t);break;case"embed":case"source":case"link":j("error",t),j("load",t);case"area":case"base":case"br":case"col":case"hr":case"keygen":case"meta":case"param":case"track":case"wbr":case"menuitem":for(s in e)if(e.hasOwnProperty(s)&&(a=e[s],a!=null))switch(s){case"children":case"dangerouslySetInnerHTML":throw Error(p(137,l));default:W(t,l,s,a,e,null)}return;default:if(go(l)){for(v in e)e.hasOwnProperty(v)&&(a=e[v],a!==void 0&&Pf(t,l,v,a,e,void 0));return}}for(c in e)e.hasOwnProperty(c)&&(a=e[c],a!=null&&W(t,l,c,a,e,null))}var Gg={};function Lg(t,l,e,a){switch(l){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"input":var n=null,u=null,i=null,c=null,f=null,s=null,v=null;for(m in e){var g=e[m];if(e.hasOwnProperty(m)&&g!=null)switch(m){case"checked":break;case"value":break;case"defaultValue":f=g;default:a.hasOwnProperty(m)||W(t,l,m,null,a,g)}}for(var r in a){var m=a[r];if(g=e[r],a.hasOwnProperty(r)&&(m!=null||g!=null))switch(r){case"type":m!==g&&(Q=!0),u=m;break;case"name":m!==g&&(Q=!0),n=m;break;case"checked":m!==g&&(Q=!0),s=m;break;case"defaultChecked":m!==g&&(Q=!0),v=m;break;case"value":m!==g&&(Q=!0),i=m;break;case"defaultValue":m!==g&&(Q=!0),c=m;break;case"children":case"dangerouslySetInnerHTML":if(m!=null)throw Error(p(137,l));break;default:m!==g&&W(t,l,r,m,a,g)}}sf(t,i,c,f,s,v,u,n);return;case"select":m=i=c=r=null;for(u in e)if(f=e[u],e.hasOwnProperty(u)&&f!=null)switch(u){case"value":break;case"multiple":m=f;default:a.hasOwnProperty(u)||W(t,l,u,null,a,f)}for(n in a)if(u=a[n],f=e[n],a.hasOwnProperty(n)&&(u!=null||f!=null))switch(n){case"value":u!==f&&(Q=!0),r=u;break;case"defaultValue":u!==f&&(Q=!0),c=u;break;case"multiple":u!==f&&(Q=!0),i=u;default:u!==f&&W(t,l,n,u,a,f)}l=c,e=i,a=m,r!=null?Ha(t,!!e,r,!1):!!a!=!!e&&(l!=null?Ha(t,!!e,l,!0):Ha(t,!!e,e?[]:"",!1));return;case"textarea":m=r=null;for(c in e)if(n=e[c],e.hasOwnProperty(c)&&n!=null&&!a.hasOwnProperty(c))switch(c){case"value":break;case"children":break;default:W(t,l,c,null,a,n)}for(i in a)if(n=a[i],u=e[i],a.hasOwnProperty(i)&&(n!=null||u!=null))switch(i){case"value":n!==u&&(Q=!0),r=n;break;case"defaultValue":n!==u&&(Q=!0),m=n;break;case"children":break;case"dangerouslySetInnerHTML":if(n!=null)throw Error(p(91));break;default:n!==u&&W(t,l,i,n,a,u)}id(t,r,m);return;case"option":for(var E in e)r=e[E],e.hasOwnProperty(E)&&r!=null&&!a.hasOwnProperty(E)&&(E==="selected"?t.selected=!1:W(t,l,E,null,a,r));for(f in a)r=a[f],m=e[f],a.hasOwnProperty(f)&&r!==m&&(r!=null||m!=null)&&(f==="selected"?(r!==m&&(Q=!0),t.selected=r&&typeof r!="function"&&typeof r!="symbol"):W(t,l,f,r,a,m));return;case"img":case"link":case"area":case"base":case"br":case"col":case"embed":case"hr":case"keygen":case"meta":case"param":case"source":case"track":case"wbr":case"menuitem":for(var S in e)r=e[S],e.hasOwnProperty(S)&&r!=null&&!a.hasOwnProperty(S)&&W(t,l,S,null,a,r);for(s in a)if(r=a[s],m=e[s],a.hasOwnProperty(s)&&r!==m&&(r!=null||m!=null))switch(s){case"children":case"dangerouslySetInnerHTML":if(r!=null)throw Error(p(137,l));break;default:W(t,l,s,r,a,m)}return;default:if(go(l)){for(var M in e)r=e[M],e.hasOwnProperty(M)&&r!==void 0&&!a.hasOwnProperty(M)&&Pf(t,l,M,void 0,a,r);for(v in a)r=a[v],m=e[v],!a.hasOwnProperty(v)||r===m||r===void 0&&m===void 0||Pf(t,l,v,r,a,m);return}}for(var d in e)r=e[d],e.hasOwnProperty(d)&&r!=null&&!a.hasOwnProperty(d)&&W(t,l,d,null,a,r);for(g in a)r=a[g],m=e[g],!a.hasOwnProperty(g)||r===m||r==null&&m==null||W(t,l,g,r,a,m)}function h0(t){switch(t){case"css":case"script":case"font":case"img":case"image":case"input":case"link":return!0;default:return!1}}function Xg(){if(typeof performance.getEntriesByType=="function"){for(var t=0,l=0,e=performance.getEntriesByType("resource"),a=0;a<e.length;a++){var n=e[a],u=n.transferSize,i=n.initiatorType,c=n.duration;if(u&&c&&h0(i)){for(i=0,c=n.responseEnd,a+=1;a<e.length;a++){var f=e[a],s=f.startTime;if(s>c)break;var v=f.transferSize,g=f.initiatorType;v&&h0(g)&&(f=f.responseEnd,i+=v*(f<c?1:(c-s)/(f-s)))}if(--a,l+=8*(u+i)/(n.duration/1e3),t++,10<t)break}}if(0<t)return l/t/1e6}return navigator.connection&&(t=navigator.connection.downlink,typeof t=="number")?t:5}var to=null,lo=null;function Pn(t){return t.nodeType===9?t:t.ownerDocument}function v0(t){switch(t){case"http://www.w3.org/2000/svg":return 1;case"http://www.w3.org/1998/Math/MathML":return 2;default:return 0}}function d1(t,l){if(t===0)switch(l){case"svg":return 1;case"math":return 2;default:return 0}return t===1&&l==="foreignObject"?0:t}function m1(t,l,e,a){return e=Pn(e).createElement(t),e[At]=a,e[Ft]=l,Dt(e,t,l),zt(e),e}function eo(t,l){return t==="textarea"||t==="noscript"||typeof l.children=="string"||typeof l.children=="number"||typeof l.children=="bigint"||typeof l.dangerouslySetInnerHTML=="object"&&l.dangerouslySetInnerHTML!==null&&l.dangerouslySetInnerHTML.__html!=null}var Wc=null;function Qg(){var t=window.event;return t&&t.type==="popstate"?t===Wc?!1:(Wc=t,!0):(Wc=null,!1)}var er=typeof setTimeout=="function"?setTimeout:void 0,Vg=typeof clearTimeout=="function"?clearTimeout:void 0,g0=typeof Promise=="function"?Promise:void 0,y0=typeof requestAnimationFrame=="function"?requestAnimationFrame:er,Zg=typeof queueMicrotask=="function"?queueMicrotask:typeof g0<"u"?function(t){return g0.resolve(null).then(t).catch(Kg)}:er;function Kg(t){setTimeout(function(){throw t})}function je(t){return t==="head"}function b0(t,l){var e=l,a=0;do{var n=e.nextSibling;if(t.removeChild(e),n&&n.nodeType===8)if(e=n.data,e==="/$"||e==="/&"){if(a===0){t.removeChild(n),en(l);return}a--}else if(e==="$"||e==="$?"||e==="$~"||e==="$!"||e==="&")a++;else if(e==="html")$c(t.ownerDocument.documentElement);else if(e==="head"){e=t.ownerDocument.head,$c(e);for(var u=e.firstChild;u;){var i=u.nextSibling,c=u.nodeName;u[fu]||c==="SCRIPT"||c==="STYLE"||c==="LINK"&&u.rel.toLowerCase()==="stylesheet"||e.removeChild(u),u=i}}else e==="body"&&$c(t.ownerDocument.body);e=n}while(e);en(l)}function p0(t,l){var e=t;t=0;do{var a=e.nextSibling;if(e.nodeType===1?l?(e._stashedDisplay=e.style.display,e.style.display="none"):(e.style.display=e._stashedDisplay||"",e.getAttribute("style")===""&&e.removeAttribute("style")):e.nodeType===3&&(l?(e._stashedText=e.nodeValue,e.nodeValue=""):e.nodeValue=e._stashedText||""),a&&a.nodeType===8)if(e=a.data,e==="/$"){if(t===0)break;t--}else e!=="$"&&e!=="$?"&&e!=="$~"&&e!=="$!"||t++;e=a}while(e)}function h1(t,l,e){if(l=CSS.escape(l)!==l?"r-"+btoa(l).replace(/=/g,""):l,t.style.viewTransitionName=l,e!=null&&(t.style.viewTransitionClass=e),e=getComputedStyle(t),e.display==="inline"){if(l=t.getClientRects(),l.length===1)var a=1;else for(var n=a=0;n<l.length;n++){var u=l[n];0<u.width&&0<u.height&&a++}a===1&&(t=t.style,t.display=l.length===1?"inline-block":"block",t.marginTop="-"+e.paddingTop,t.marginBottom="-"+e.paddingBottom)}}function v1(t,l){t=t.style,l=l.style;var e=l!=null?l.hasOwnProperty("viewTransitionName")?l.viewTransitionName:l.hasOwnProperty("view-transition-name")?l["view-transition-name"]:null:null;t.viewTransitionName=e==null||typeof e=="boolean"?"":(""+e).trim(),e=l!=null?l.hasOwnProperty("viewTransitionClass")?l.viewTransitionClass:l.hasOwnProperty("view-transition-class")?l["view-transition-class"]:null:null,t.viewTransitionClass=e==null||typeof e=="boolean"?"":(""+e).trim(),t.display==="inline-block"&&(l==null?t.display=t.margin="":(e=l.display,t.display=e==null||typeof e=="boolean"?"":e,e=l.margin,e!=null?t.margin=e:(e=l.hasOwnProperty("marginTop")?l.marginTop:l["margin-top"],t.marginTop=e==null||typeof e=="boolean"?"":e,l=l.hasOwnProperty("marginBottom")?l.marginBottom:l["margin-bottom"],t.marginBottom=l==null||typeof l=="boolean"?"":l)))}function g1(t,l,e){return e=e.ownerDocument.defaultView,{rect:t,abs:l.position==="absolute"||l.position==="fixed",clip:l.clipPath!=="none"||l.overflow!=="visible"||l.filter!=="none"||l.mask!=="none"||l.mask!=="none"||l.borderRadius!=="0px",view:0<=t.bottom&&0<=t.right&&t.top<=e.innerHeight&&t.left<=e.innerWidth}}function ao(t){var l=t.getBoundingClientRect(),e=getComputedStyle(t);return g1(l,e,t)}function Jg(t){var l=t.getBoundingClientRect();l=new DOMRect(l.x+2e4,l.y+2e4,l.width,l.height);var e=getComputedStyle(t);return g1(l,e,t)}function kg(t){return t.documentElement.clientHeight}function Wg(t){this.addEventListener("load",t),this.addEventListener("error",t)}function Fg(t,l,e,a,n,u,i,c,f){var s=l.nodeType===9?l:l.ownerDocument;try{var v=s.startViewTransition({update:function(){var r=s.defaultView,m=r.navigation&&r.navigation.transition,E=s.fonts.status;a();var S=[];if(E==="loaded"&&(kg(s),s.fonts.status==="loading"&&S.push(s.fonts.ready)),E=S.length,t!==null)for(var M=t.suspenseyImages,d=0,o=0;o<M.length;o++){var h=M[o];if(!h.complete){var y=h.getBoundingClientRect();if(0<y.bottom&&0<y.right&&y.top<r.innerHeight&&y.left<r.innerWidth){if(d+=O1(h),d>ni){S.length=E;break}h=new Promise(Wg.bind(h)),S.push(h)}}}if(0<S.length)return r=Promise.race([Promise.all(S),new Promise(function(z){return setTimeout(z,500)})]).then(n,n),(m?Promise.allSettled([m.finished,r]):r).then(u,u);if(n(),m)return m.finished.then(u,u);u()},types:e});s.__reactViewTransition=v;var g=[];return v.ready.then(function(){for(var r=s.documentElement.getAnimations({subtree:!0}),m=0;m<r.length;m++){var E=r[m],S=E.effect,M=S.pseudoElement;if(M!=null&&M.startsWith("::view-transition")){g.push(E),E=S.getKeyframes();for(var d=M=void 0,o=!0,h=0;h<E.length;h++){var y=E[h],z=y.width;if(M===void 0)M=z;else if(M!==z){o=!1;break}if(z=y.height,d===void 0)d=z;else if(d!==z){o=!1;break}delete y.width,delete y.height,y.transform==="none"&&delete y.transform}o&&M!==void 0&&d!==void 0&&(S.setKeyframes(E),o=getComputedStyle(S.target,S.pseudoElement),o.width!==M||o.height!==d)&&(o=E[0],o.width=M,o.height=d,o=E[E.length-1],o.width=M,o.height=d,S.setKeyframes(E))}}i()},function(r){s.__reactViewTransition===v&&(s.__reactViewTransition=null);try{typeof r=="object"&&r!==null&&r.name==="InvalidStateError"&&(r.message==="View transition was skipped because document visibility state is hidden."||r.message==="Skipping view transition because document visibility state has become hidden."||r.message==="Skipping view transition because viewport size changed."||r.message==="Transition was aborted because of invalid state")&&(r=null),r!==null&&f(r)}finally{a(),n(),i()}}),v.finished.finally(function(){for(var r=0;r<g.length;r++)g[r].cancel();s.__reactViewTransition===v&&(s.__reactViewTransition=null),c()}),v}catch{return a(),n(),i(),null}}function Ke(t,l){this._scope=document.documentElement,this._selector="::view-transition-"+t+"("+l+")"}Ke.prototype.animate=function(t,l){return l=typeof l=="number"?{duration:l}:tt({},l),l.pseudoElement=this._selector,this._scope.animate(t,l)};Ke.prototype.getAnimations=function(){for(var t=this._scope,l=this._selector,e=t.getAnimations({subtree:!0}),a=[],n=0;n<e.length;n++){var u=e[n].effect;u!==null&&u.target===t&&u.pseudoElement===l&&a.push(e[n])}return a};Ke.prototype.getComputedStyle=function(){return getComputedStyle(this._scope,this._selector)};function y1(t){return{name:t,group:new Ke("group",t),imagePair:new Ke("image-pair",t),old:new Ke("old",t),new:new Ke("new",t)}}function cl(t){this._fragmentFiber=t,this._observers=this._eventListeners=null}cl.prototype.addEventListener=function(t,l,e){var a=null,n=null;if(!(e!=null&&typeof e!="boolean"&&(a=e.signal||null,a!==null&&a.aborted))){this._eventListeners===null&&(this._eventListeners=[]);var u=this._eventListeners;if(b1(u,t,l,e)===-1){var i=this,c=l;e!=null&&typeof e!="boolean"&&e.once===!0&&(c=function(f){i.removeEventListener(t,l,e),typeof l=="function"?l.call(this,f):l.handleEvent(f)}),a!==null&&(n=i.removeEventListener.bind(i,t,l,e),a.addEventListener("abort",n,{once:!0}),n=a.removeEventListener.bind(a,"abort",n)),a=Ia(e),u.push({type:t,listener:l,optionsOrUseCapture:e,attachedListener:c,cleanup:n}),Wt(this._fragmentFiber.child,!1,$g,t,c,a)}this._eventListeners=u}};function $g(t,l,e,a){return bt(t).addEventListener(l,e,a),!1}cl.prototype.removeEventListener=function(t,l,e){var a=this._eventListeners;if(a!==null&&(l=b1(a,t,l,e),l!==-1)){var n=a[l];e=n.attachedListener;var u=n.cleanup;n=Ia(n.optionsOrUseCapture),Wt(this._fragmentFiber.child,!1,Ig,t,e,n),a.splice(l,1),u!==null&&u()}};function Ig(t,l,e,a){return bt(t).removeEventListener(l,e,a),!1}function Ia(t){return t!=null&&typeof t!="boolean"&&(t.once===!0||t.signal instanceof AbortSignal)?{capture:t.capture,passive:t.passive}:t}function S0(t){return t==null?"c=0":typeof t=="boolean"?"c="+(t?"1":"0"):"c="+(t.capture?"1":"0")}function b1(t,l,e,a){if(t.length===0)return-1;a=S0(a);for(var n=0;n<t.length;n++){var u=t[n];if(u.type===l&&u.listener===e&&S0(u.optionsOrUseCapture)===a)return n}return-1}cl.prototype.dispatchEvent=function(t){var l=ia(this._fragmentFiber);if(l===null)return!0;l=bt(l);var e=this._eventListeners;if(e!==null&&0<e.length||!t.bubbles){var a=l.nodeType===9?l.createComment(""):document.createTextNode("");if(e)for(var n=0;n<e.length;n++){var u=e[n];a.addEventListener(u.type,u.attachedListener,Ia(u.optionsOrUseCapture))}if(l.appendChild(a),t=a.dispatchEvent(t),e)for(n=0;n<e.length;n++)u=e[n],a.removeEventListener(u.type,u.attachedListener,Ia(u.optionsOrUseCapture));return l.removeChild(a),t}return l.dispatchEvent(t)};cl.prototype.focus=function(t){Wt(this._fragmentFiber.child,!0,p1,t,void 0,void 0)};function p1(t,l){return t.tag===6?!1:(t=bt(t),ry(t,l))}cl.prototype.focusLast=function(t){var l=[];Wt(this._fragmentFiber.child,!0,ar,l,void 0,void 0);for(var e=l.length-1;0<=e&&!p1(l[e],t);e--);};function ar(t,l){return l.push(t),!1}cl.prototype.blur=function(){var t=ia(this._fragmentFiber);t!==null&&(t=bt(t),t=Pn(t).activeElement,t!==null&&Wt(this._fragmentFiber.child,!1,Pg,t,void 0,void 0))};function Pg(t,l){return t.tag===6?!1:(t=bt(t),t===l||t.contains(l)?(l.blur(),!0):!1)}cl.prototype.observeUsing=function(t){this._observers===null&&(this._observers=new Set),this._observers.add(t),Wt(this._fragmentFiber.child,!1,ty,t,void 0,void 0)};function ty(t,l){return t.tag===6||(t=bt(t),l.observe(t)),!1}cl.prototype.unobserveUsing=function(t){var l=this._observers;if(l!==null&&l.has(t)){l.delete(t),Wt(this._fragmentFiber.child,!1,ly,t,void 0,void 0);for(var e=l=0;e<wl.length;e++){var a=wl[e];a.fragmentInstance===this&&a.observer===t?t.unobserve(a.instance):wl[l++]=a}wl.length=l}};function ly(t,l){return t.tag===6||(t=bt(t),l.unobserve(t)),!1}var wl=[],Fc=!1;function ey(t,l,e){wl.push({fragmentInstance:t,observer:l,instance:e}),Fc||(Fc=!0,sy(function(){Fc=!1;var a=wl;wl=[];for(var n=0;n<a.length;n++){var u=a[n];u.observer.unobserve(u.instance)}}))}cl.prototype.getClientRects=function(){var t=[];return Wt(this._fragmentFiber.child,!1,ay,t,void 0,void 0),t};function ay(t,l){if(t.tag===6){t=t.stateNode;var e=t.ownerDocument.createRange();e.selectNodeContents(t),l.push.apply(l,e.getClientRects())}else t=bt(t),l.push.apply(l,t.getClientRects());return!1}cl.prototype.getRootNode=function(t){var l=ia(this._fragmentFiber);return l===null?this:bt(l).getRootNode(t)};cl.prototype.compareDocumentPosition=function(t){var l=ia(this._fragmentFiber);if(l===null)return Node.DOCUMENT_POSITION_DISCONNECTED;var e=[];Wt(this._fragmentFiber.child,!1,ar,e,void 0,void 0);var a=bt(l);if(e.length===0){if(e=a,Pr(this._fragmentFiber)){t:{for(l=this._fragmentFiber.return;l!==null;){if(l.tag===4){l=l.stateNode.containerInfo;break t}if(l.tag===3||l.tag===5||l.tag===27)break;l=l.return}l=null}l!=null&&(e=l)}l=this._fragmentFiber;var n=a=e.compareDocumentPosition(t);return e===t?n=Node.DOCUMENT_POSITION_CONTAINS:a&Node.DOCUMENT_POSITION_CONTAINED_BY&&(e=L0(l)[1],e===null?n=Node.DOCUMENT_POSITION_PRECEDING:(t=bt(e).compareDocumentPosition(t),n=t===0||t&Node.DOCUMENT_POSITION_FOLLOWING?Node.DOCUMENT_POSITION_FOLLOWING:Node.DOCUMENT_POSITION_PRECEDING)),n|=Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC}l=bt(e[0]),n=bt(e[e.length-1]);var u=Pr(this._fragmentFiber)?l.parentElement:a;if(u==null)return Node.DOCUMENT_POSITION_DISCONNECTED;a=u.compareDocumentPosition(l)&Node.DOCUMENT_POSITION_CONTAINED_BY,u=u.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_CONTAINED_BY;var i=l.compareDocumentPosition(t),c=n.compareDocumentPosition(t),f=i&Node.DOCUMENT_POSITION_CONTAINED_BY||c&Node.DOCUMENT_POSITION_CONTAINED_BY;return c=a&&u&&i&Node.DOCUMENT_POSITION_FOLLOWING&&c&Node.DOCUMENT_POSITION_PRECEDING,l=a&&l===t||u&&n===t||f||c?Node.DOCUMENT_POSITION_CONTAINED_BY:!a&&l===t||!u&&n===t?Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC:i,l&Node.DOCUMENT_POSITION_DISCONNECTED||l&Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC||ny(l,this._fragmentFiber,e[0],e[e.length-1],t)?l:Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC};function ny(t,l,e,a,n){var u=Ze(n);if(t&Node.DOCUMENT_POSITION_CONTAINED_BY){if(e=!!u)t:{for(;u!==null;){if(u.tag===7&&(u===l||u.alternate===l)){e=!0;break t}u=u.return}e=!1}return e}if(t&Node.DOCUMENT_POSITION_CONTAINS){if(u===null)return u=n.ownerDocument,n===u||n===u.documentElement||n===u.body;t:{for(u=l,l=ia(l);u!==null;){if(!(u.tag!==5&&u.tag!==3&&u.tag!==27||u!==l&&u.alternate!==l)){u=!0;break t}u=u.return}u=!1}return u}return t&Node.DOCUMENT_POSITION_PRECEDING?((l=!!u)&&!(l=u===e)&&(l=Pc(e,u,ts),l===null?l=!1:(Wt(l,!0,xh,u,e),u=Ta,Ta=null,l=u!==null)),l):t&Node.DOCUMENT_POSITION_FOLLOWING?((l=!!u)&&!(l=u===a)&&(l=Pc(a,u,ts),l===null?l=!1:(Wt(l,!0,Hh,u,a),u=Ta,Ic=Ta=null,l=u!==null)),l):!1}function E0(t,l){var e=t.ownerDocument.createRange();e.selectNodeContents(t),t=e.getBoundingClientRect(),window.scrollTo(window.scrollX+t.left,l?window.scrollY+t.top:window.scrollY+t.bottom-window.innerHeight)}cl.prototype.scrollIntoView=function(t){if(typeof t=="object")throw Error(p(566));var l=[];Wt(this._fragmentFiber.child,!1,ar,l,void 0,void 0);var e=t!==!1;if(l.length===0){var a=L0(this._fragmentFiber);if(a=e?a[1]||a[0]||ia(this._fragmentFiber):a[0]||a[1],a===null)return;if(a.tag===6){t=bt(a),E0(t,e);return}if(a=bt(a),a.nodeType!==9){if(a.nodeType===11){e="host"in a?a.host:null,e!==null&&e.scrollIntoView(t);return}a.scrollIntoView(t)}}for(a=e?l.length-1:0;a!==(e?-1:l.length);){var n=l[a];n.tag===6?(n=bt(n),E0(n,e)):bt(n).scrollIntoView(t),a+=e?-1:1}};function uy(t,l){return t=bt(t),S1(t,l),!1}function S1(t,l){t.reactFragments==null&&(t.reactFragments=new Set),t.reactFragments.add(l)}function E1(t,l){var e=l._eventListeners;if(e!==null)for(var a=0;a<e.length;a++){var n=e[a];t.addEventListener(n.type,n.attachedListener,Ia(n.optionsOrUseCapture))}t.nodeType!==3&&(e=l._observers,e!==null&&e.forEach(function(u){for(var i=0,c=0;c<wl.length;c++){var f=wl[c];(f.fragmentInstance!==l||f.observer!==u||f.instance!==t)&&(wl[i++]=f)}wl.length=i,u.observe(t)}),S1(t,l))}function iy(t,l){var e=l._eventListeners;if(e!==null)for(var a=0;a<e.length;a++){var n=e[a];t.removeEventListener(n.type,n.attachedListener,Ia(n.optionsOrUseCapture))}t.nodeType!==3&&(e=l._observers,e!==null&&e.forEach(function(u){typeof u.rootMargin=="string"?ey(l,u,t):u.unobserve(t)}),t.reactFragments!=null&&t.reactFragments.delete(l))}function no(t){var l=t.firstChild;for(l&&l.nodeType===10&&(l=l.nextSibling);l;){var e=l;switch(l=l.nextSibling,e.nodeName){case"HTML":case"HEAD":case"BODY":no(e),qi(e);continue;case"SCRIPT":case"STYLE":continue;case"LINK":if(e.rel.toLowerCase()==="stylesheet")continue}t.removeChild(e)}}function cy(t,l,e,a){for(;t.nodeType===1;){var n=e;if(t.nodeName.toLowerCase()!==l.toLowerCase()){if(!a&&(t.nodeName!=="INPUT"||t.type!=="hidden"))break}else if(a){if(!t[fu])switch(l){case"meta":if(!t.hasAttribute("itemprop"))break;return t;case"link":if(u=t.getAttribute("rel"),u==="stylesheet"&&t.hasAttribute("data-precedence"))break;if(u!==n.rel||t.getAttribute("href")!==(n.href==null||n.href===""?null:n.href)||t.getAttribute("crossorigin")!==(n.crossOrigin==null?null:n.crossOrigin)||t.getAttribute("title")!==(n.title==null?null:n.title))break;return t;case"style":if(t.hasAttribute("data-precedence"))break;return t;case"script":if(u=t.getAttribute("src"),(u!==(n.src==null?null:n.src)||t.getAttribute("type")!==(n.type==null?null:n.type)||t.getAttribute("crossorigin")!==(n.crossOrigin==null?null:n.crossOrigin))&&u&&t.hasAttribute("async")&&!t.hasAttribute("itemprop"))break;return t;default:return t}}else if(l==="input"&&t.type==="hidden"){var u=n.name==null?null:""+n.name;if(n.type==="hidden"&&t.getAttribute("name")===u)return t}else return t;if(t=yl(t.nextSibling),t===null)break}return null}function fy(t,l,e){if(l==="")return null;for(;t.nodeType!==3;)if((t.nodeType!==1||t.nodeName!=="INPUT"||t.type!=="hidden")&&!e||(t=yl(t.nextSibling),t===null))return null;return t}function T1(t,l){for(;t.nodeType!==8;)if((t.nodeType!==1||t.nodeName!=="INPUT"||t.type!=="hidden")&&!l||(t=yl(t.nextSibling),t===null))return null;return t}function uo(t){return t.data==="$?"||t.data==="$~"}function nr(t){return t.data==="$!"||t.data==="$?"&&t.ownerDocument.readyState!=="loading"}function oy(t,l){var e=t.ownerDocument;if(t.data==="$~")t._reactRetry=l;else if(t.data!=="$?"||e.readyState!=="loading")l();else{var a=function(){l(),e.removeEventListener("DOMContentLoaded",a)};e.addEventListener("DOMContentLoaded",a),t._reactRetry=a}}function yl(t){for(;t!=null;t=t.nextSibling){var l=t.nodeType;if(l===1||l===3)break;if(l===8){if(l=t.data,l==="$"||l==="$!"||l==="$?"||l==="$~"||l==="&"||l==="F!"||l==="F")break;if(l==="/$"||l==="/&")return null}}return t}var io=null;function T0(t){t=t.nextSibling;for(var l=0;t;){if(t.nodeType===8){var e=t.data;if(e==="/$"||e==="/&"){if(l===0)return yl(t.nextSibling);l--}else e!=="$"&&e!=="$!"&&e!=="$?"&&e!=="$~"&&e!=="&"||l++}t=t.nextSibling}return null}function z0(t){t=t.previousSibling;for(var l=0;t;){if(t.nodeType===8){var e=t.data;if(e==="$"||e==="$!"||e==="$?"||e==="$~"||e==="&"){if(l===0)return t;l--}else e!=="/$"&&e!=="/&"||l++}t=t.previousSibling}return null}function ry(t,l){function e(){a=!0}if(t.ownerDocument.activeElement===t)return!0;var a=!1;try{t.ownerDocument.addEventListener("focus",e,!0),(t.focus||HTMLElement.prototype.focus).call(t,l)}finally{t.ownerDocument.removeEventListener("focus",e,!0)}return a}function sy(t){y0(function(){y0(function(l){return t(l)})})}function z1(t,l,e){switch(l=Pn(e),t){case"html":if(t=l.documentElement,!t)throw Error(p(452));return t;case"head":if(t=l.head,!t)throw Error(p(453));return t;case"body":if(t=l.body,!t)throw Error(p(454));return t;default:throw Error(p(451))}}function w1(t,l,e){for(var a in e){var n=e[a];e.hasOwnProperty(a)&&n!=null&&W(t,l,a,null,Gg,n)}e.dangerouslySetInnerHTML!=null&&(t.textContent=""),t.onclick===ql&&(t.onclick=null),qi(t)}function $c(t){for(var l=t.attributes;l.length;)t.removeAttributeNode(l[0]);qi(t)}var bl=new Map,w0=new Set;function tu(t){if(typeof t.getRootNode=="function"){var l=t.getRootNode();if(l.nodeType===9||l.nodeType===11)return l}return t.nodeType===9?t:t.ownerDocument}var ce=K.d;K.d={f:dy,r:my,D:hy,C:vy,L:gy,m:yy,X:py,S:by,M:Sy};function dy(){var t=ce.f(),l=$i();return t||l}function my(t){var l=nn(t);l!==null&&l.tag===5&&l.type==="form"?fm(l):ce.r(t)}var on=typeof document>"u"?null:document;function N1(t,l,e){var a=on;if(a&&typeof l=="string"&&l){var n=hl(l);n='link[rel="'+t+'"][href="'+n+'"]',typeof e=="string"&&(n+='[crossorigin="'+e+'"]'),w0.has(n)||(w0.add(n),t={rel:t,crossOrigin:e,href:l},a.querySelector(n)===null&&(l=a.createElement("link"),Dt(l,"link",t),zt(l),a.head.appendChild(l)))}}function hy(t){ce.D(t),N1("dns-prefetch",t,null)}function vy(t,l){ce.C(t,l),N1("preconnect",t,l)}function gy(t,l,e){ce.L(t,l,e);var a=on;if(a&&t&&l){var n='link[rel="preload"][as="'+hl(l)+'"]';l==="image"&&e&&e.imageSrcSet?(n+='[imagesrcset="'+hl(e.imageSrcSet)+'"]',typeof e.imageSizes=="string"&&(n+='[imagesizes="'+hl(e.imageSizes)+'"]')):n+='[href="'+hl(t)+'"]';var u=n;switch(l){case"style":u=Pa(t);break;case"script":u=rn(t)}if(!(bl.has(u)||(t=tt({rel:"preload",href:l==="image"&&e&&e.imageSrcSet?void 0:t,as:l},e),bl.set(u,t),a.querySelector(n)!==null||l==="style"&&a.querySelector(hu(u))||l==="script"&&a.querySelector(vu(u))))){var i=a.createElement("link");Dt(i,"link",t),l==="style"&&(i[si]=!0,i.onload=i.onerror=function(){td(i)}),zt(i),a.head.appendChild(i)}}}function yy(t,l){ce.m(t,l);var e=on;if(e&&t){var a=l&&typeof l.as=="string"?l.as:"script",n='link[rel="modulepreload"][as="'+hl(a)+'"][href="'+hl(t)+'"]',u=n;switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":u=rn(t)}if(!bl.has(u)&&(t=tt({rel:"modulepreload",href:t},l),bl.set(u,t),e.querySelector(n)===null)){switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":if(e.querySelector(vu(u)))return}a=e.createElement("link"),Dt(a,"link",t),zt(a),e.head.appendChild(a)}}}function by(t,l,e){ce.S(t,l,e);var a=on;if(a&&t){var n=xa(a).hoistableStyles,u=Pa(t);l=l||"default";var i=n.get(u);if(!i){var c={loading:0,preload:null};if(i=a.querySelector(hu(u)))c.loading=5;else{t=tt({rel:"stylesheet",href:t,"data-precedence":l},e),(e=bl.get(u))&&ur(t,e);var f=i=a.createElement("link");zt(f),Dt(f,"link",t),f._p=new Promise(function(s,v){f.onload=s,f.onerror=v}),f.addEventListener("load",function(){c.loading|=1}),f.addEventListener("error",function(){c.loading|=2}),c.loading|=4,ei(i,l,a)}i={type:"stylesheet",instance:i,count:1,state:c},n.set(u,i)}}}function py(t,l){ce.X(t,l);var e=on;if(e&&t){var a=xa(e).hoistableScripts,n=rn(t),u=a.get(n);u||(u=e.querySelector(vu(n)),u||(t=tt({src:t,async:!0},l),(l=bl.get(n))&&ir(t,l),u=e.createElement("script"),zt(u),Dt(u,"link",t),e.head.appendChild(u)),u={type:"script",instance:u,count:1,state:null},a.set(n,u))}}function Sy(t,l){ce.M(t,l);var e=on;if(e&&t){var a=xa(e).hoistableScripts,n=rn(t),u=a.get(n);u||(u=e.querySelector(vu(n)),u||(t=tt({src:t,async:!0,type:"module"},l),(l=bl.get(n))&&ir(t,l),u=e.createElement("script"),zt(u),Dt(u,"link",t),e.head.appendChild(u)),u={type:"script",instance:u,count:1,state:null},a.set(n,u))}}function N0(t,l,e,a){var n=(n=ze.current)?tu(n):null;if(!n)throw Error(p(446));switch(t){case"meta":case"title":return null;case"style":return typeof e.precedence=="string"&&typeof e.href=="string"?(e=Pa(e.href),l=xa(n).hoistableStyles,a=l.get(e),a||(a={type:"style",instance:null,count:0,state:null},l.set(e,a)),a):{type:"void",instance:null,count:0,state:null};case"link":if(e.rel==="stylesheet"&&typeof e.href=="string"&&typeof e.precedence=="string"){t=Pa(e.href);var u=xa(n).hoistableStyles,i=u.get(t);if(i||(n=n.ownerDocument||n,i={type:"stylesheet",instance:null,count:0,state:{loading:0,preload:null}},u.set(t,i),(u=n.querySelector(hu(t)))?u._p||(i.instance=u,i.state.loading=5):(u=bl.get(t),u||(u={rel:"preload",as:"style",href:e.href,crossOrigin:e.crossOrigin,integrity:e.integrity,media:e.media,hrefLang:e.hrefLang,referrerPolicy:e.referrerPolicy},bl.set(t,u)),Ey(n,t,u,i.state))),l&&a===null)throw Error(p(528,""));return i}if(l&&a!==null)throw Error(p(529,""));return null;case"script":return l=e.async,e=e.src,typeof e=="string"&&l&&typeof l!="function"&&typeof l!="symbol"?(e=rn(e),l=xa(n).hoistableScripts,a=l.get(e),a||(a={type:"script",instance:null,count:0,state:null},l.set(e,a)),a):{type:"void",instance:null,count:0,state:null};default:throw Error(p(444,t))}}function Pa(t){return'href="'+hl(t)+'"'}function hu(t){return'link[rel="stylesheet"]['+t+"]"}function _1(t){return tt({},t,{"data-precedence":t.precedence,precedence:null})}function Ey(t,l,e,a){if(l=t.querySelector('link[rel="preload"][as="style"]['+l+"]")){if(l[si]!==!0){a.loading=1;return}}else l=t.createElement("link"),l[si]=!0,l.onload=l.onerror=td.bind(null,l),Dt(l,"link",e),zt(l),t.head.appendChild(l);a.preload=l,l.addEventListener("load",function(){return a.loading|=1}),l.addEventListener("error",function(){return a.loading|=2})}function rn(t){return'[src="'+hl(t)+'"]'}function vu(t){return"script[async]"+t}function _0(t,l,e){if(l.count++,l.instance===null)switch(l.type){case"style":var a=t.querySelector('style[data-href~="'+hl(e.href)+'"]');if(a)return l.instance=a,zt(a),a;var n=tt({},e,{"data-href":e.href,"data-precedence":e.precedence,href:null,precedence:null});return a=(t.ownerDocument||t).createElement("style"),zt(a),Dt(a,"style",n),ei(a,e.precedence,t),l.instance=a;case"stylesheet":n=Pa(e.href);var u=t.querySelector(hu(n));if(u)return l.state.loading|=4,l.instance=u,zt(u),u;a=_1(e),(n=bl.get(n))&&ur(a,n),u=(t.ownerDocument||t).createElement("link"),zt(u);var i=u;return i._p=new Promise(function(c,f){i.onload=c,i.onerror=f}),Dt(u,"link",a),l.state.loading|=4,ei(u,e.precedence,t),l.instance=u;case"script":return u=rn(e.src),(n=t.querySelector(vu(u)))?(l.instance=n,zt(n),n):(a=e,(n=bl.get(u))&&(a=tt({},e),ir(a,n)),t=t.ownerDocument||t,n=t.createElement("script"),zt(n),Dt(n,"link",a),t.head.appendChild(n),l.instance=n);case"void":return null;default:throw Error(p(443,l.type))}else l.type==="stylesheet"&&(l.state.loading&4)===0&&(a=l.instance,l.state.loading|=4,ei(a,e.precedence,t));return l.instance}function ei(t,l,e){for(var a=e.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),n=a.length?a[a.length-1]:null,u=n,i=0;i<a.length;i++){var c=a[i];if(c.dataset.precedence===l)u=c;else if(u!==n)break}u?u.parentNode.insertBefore(t,u.nextSibling):(l=e.nodeType===9?e.head:e,l.insertBefore(t,l.firstChild))}function ur(t,l){t.crossOrigin==null&&(t.crossOrigin=l.crossOrigin),t.referrerPolicy==null&&(t.referrerPolicy=l.referrerPolicy),t.title==null&&(t.title=l.title)}function ir(t,l){t.crossOrigin==null&&(t.crossOrigin=l.crossOrigin),t.referrerPolicy==null&&(t.referrerPolicy=l.referrerPolicy),t.integrity==null&&(t.integrity=l.integrity)}var ai=null;function A0(t,l,e){if(ai===null){var a=new Map,n=ai=new Map;n.set(e,a)}else n=ai,a=n.get(e),a||(a=new Map,n.set(e,a));if(a.has(t))return a;for(a.set(t,null),e=e.getElementsByTagName(t),n=0;n<e.length;n++){var u=e[n];if(!(u[fu]||u[At]||t==="link"&&u.getAttribute("rel")==="stylesheet")&&u.namespaceURI!=="http://www.w3.org/2000/svg"){var i=u.getAttribute(l)||"";i=t+i;var c=a.get(i);c?c.push(u):a.set(i,[u])}}return a}function co(t,l,e){t=t.ownerDocument||t,t.head.insertBefore(e,l==="title"?t.querySelector("head > title"):null)}function Ty(t,l,e){if(e===1||l.itemProp!=null)return!1;switch(t){case"meta":case"title":return!0;case"style":if(typeof l.precedence!="string"||typeof l.href!="string"||l.href==="")break;return!0;case"link":if(typeof l.rel!="string"||typeof l.href!="string"||l.href===""||l.onLoad||l.onError)break;return l.rel==="stylesheet"?(t=l.disabled,typeof l.precedence=="string"&&t==null):!0;case"script":if(l.async&&typeof l.async!="function"&&typeof l.async!="symbol"&&!l.onLoad&&!l.onError&&l.src&&typeof l.src=="string")return!0}return!1}function O0(t,l){return t==="img"&&l.src!=null&&l.src!==""&&l.onLoad==null&&l.loading!=="lazy"}function A1(t){return!(t.type==="stylesheet"&&(t.state.loading&3)===0)}function O1(t){return(t.width||100)*(t.height||100)*(typeof devicePixelRatio=="number"?devicePixelRatio:1)*.25}function M0(t,l){typeof l.decode=="function"&&(t.imgCount++,l.complete||(t.imgBytes+=O1(l),t.suspenseyImages.push(l)),t=Ny.bind(t),l.decode().then(t,t))}function zy(t,l,e,a){if(e.type==="stylesheet"&&(typeof a.media!="string"||matchMedia(a.media).matches!==!1)&&(e.state.loading&4)===0){if(e.instance===null){var n=Pa(a.href),u=l.querySelector(hu(n));if(u){l=u._p,l!==null&&typeof l=="object"&&typeof l.then=="function"&&(t.count++,t=lu.bind(t),l.then(t,t)),e.state.loading|=4,e.instance=u,zt(u);return}u=l.ownerDocument||l,a=_1(a),(n=bl.get(n))&&ur(a,n),u=u.createElement("link"),zt(u);var i=u;i._p=new Promise(function(c,f){i.onload=c,i.onerror=f}),Dt(u,"link",a),e.instance=u}t.stylesheets===null&&(t.stylesheets=new Map),t.stylesheets.set(e,l),(l=e.state.preload)&&(e.state.loading&3)===0&&(t.count++,e=lu.bind(t),l.addEventListener("load",e),l.addEventListener("error",e))}}var ni=0;function wy(t,l){return t.stylesheets&&t.count===0&&ui(t,t.stylesheets),0<t.count||0<t.imgCount?function(e){var a=setTimeout(function(){if(t.stylesheets&&ui(t,t.stylesheets),t.unsuspend){var u=t.unsuspend;t.unsuspend=null,u()}},6e4+l);0<t.imgBytes&&ni===0&&(ni=62500*Xg());var n=setTimeout(function(){if(t.waitingForImages=!1,t.count===0&&(t.stylesheets&&ui(t,t.stylesheets),t.unsuspend)){var u=t.unsuspend;t.unsuspend=null,u()}},(t.imgBytes>ni?50:800)+l);return t.unsuspend=e,function(){t.unsuspend=null,clearTimeout(a),clearTimeout(n)}}:null}function M1(t){if(t.count===0&&(t.imgCount===0||!t.waitingForImages)){if(t.stylesheets)ui(t,t.stylesheets);else if(t.unsuspend){var l=t.unsuspend;t.unsuspend=null,l()}}}function lu(){this.count--,M1(this)}function Ny(){this.imgCount--,M1(this)}var xi=null;function ui(t,l){t.stylesheets=null,t.unsuspend!==null&&(t.count++,xi=new Map,l.forEach(_y,t),xi=null,lu.call(t))}function _y(t,l){if(!(l.state.loading&4)){var e=xi.get(t);if(e)var a=e.get(null);else{e=new Map,xi.set(t,e);for(var n=t.querySelectorAll("link[data-precedence],style[data-precedence]"),u=0;u<n.length;u++){var i=n[u];(i.nodeName==="LINK"||i.getAttribute("media")!=="not all")&&(e.set(i.dataset.precedence,i),a=i)}a&&e.set(null,a)}n=l.instance,i=n.getAttribute("data-precedence"),u=e.get(i)||a,u===a&&e.set(null,n),e.set(i,n),this.count++,a=lu.bind(this),n.addEventListener("load",a),n.addEventListener("error",a),u?u.parentNode.insertBefore(n,u.nextSibling):(t=t.nodeType===9?t.head:t,t.insertBefore(n,t.firstChild)),l.state.loading|=4}}var tn={$$typeof:Bl,Provider:null,Consumer:null,_currentValue:Je,_currentValue2:Je,_threadCount:0};function Ay(t,l,e,a,n,u,i,c,f){this.tag=1,this.containerInfo=t,this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.next=this.pendingContext=this.context=this.cancelPendingCommit=null,this.callbackPriority=0,this.expirationTimes=Nc(-1),this.entangledLanes=this.shellSuspendCounter=this.errorRecoveryDisabledLanes=this.expiredLanes=this.warmLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=Nc(0),this.hiddenUpdates=Nc(null),this.identifierPrefix=a,this.onUncaughtError=n,this.onCaughtError=u,this.onRecoverableError=i,this.pooledCache=null,this.pooledCacheLanes=0,this.formState=f,this.transitionTypes=null,this.incompleteTransitions=new Map}function C1(t,l,e,a,n,u,i,c,f,s,v,g){return t=new Ay(t,l,e,i,f,s,v,g,c),l=1,u===!0&&(l|=24),u=Jt(3,null,null,l),t.current=u,u.stateNode=t,l=_o(),l.refCount++,t.pooledCache=l,l.refCount++,u.memoizedState={element:a,isDehydrated:e,cache:l},Mo(u),t}function D1(t){return t?(t=Ca,t):Ca}function U1(t,l,e,a,n,u){n=D1(n),a.context===null?a.context=n:a.pendingContext=n,a=Ne(l),a.payload={element:e},u=u===void 0?null:u,u!==null&&(a.callback=u),e=_e(t,a,l),e!==null&&(kt(e,t,l),Rn(e,t,l))}function C0(t,l){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var e=t.retryLane;t.retryLane=e!==0&&e<l?e:l}}function cr(t,l){C0(t,l),(t=t.alternate)&&C0(t,l)}function R1(t){if(t.tag===13||t.tag===31){var l=oa(t,67108864);l!==null&&kt(l,t,67108864),cr(t,67108864)}}function D0(t){if(t.tag===13||t.tag===31){var l=ul();l=ho(l);var e=oa(t,l);e!==null&&kt(e,t,l),cr(t,l)}}var ln=!0;function Oy(t,l,e,a){var n=D.T;D.T=null;var u=K.p;try{K.p=2,fr(t,l,e,a)}finally{K.p=u,D.T=n}}function My(t,l,e,a){var n=D.T;D.T=null;var u=K.p;try{K.p=8,fr(t,l,e,a)}finally{K.p=u,D.T=n}}function fr(t,l,e,a){if(ln){var n=fo(a);if(n===null)kc(t,l,a,Hi,e),U0(t,a);else if(Dy(n,t,l,e,a))a.stopPropagation();else if(U0(t,a),l&4&&-1<Cy.indexOf(t)){for(;n!==null;){var u=nn(n);if(u!==null)switch(u.tag){case 3:if(u=u.stateNode,u.current.memoizedState.isDehydrated){var i=Xe(u.pendingLanes);if(i!==0){var c=u;for(c.pendingLanes|=2,c.entangledLanes|=2;i;){var f=1<<31-nl(i);c.entanglements[1]|=f,i&=~f}Vl(u),(Z&6)===0&&(Mi=el()+500,mu(0,!1))}}break;case 31:case 13:c=oa(u,2),c!==null&&kt(c,u,2),$i(),cr(u,2)}if(u=fo(a),u===null&&kc(t,l,a,Hi,e),u===n)break;n=u}n!==null&&a.stopPropagation()}else kc(t,l,a,null,e)}}function fo(t){return t=yo(t),or(t)}var Hi=null;function or(t){if(Hi=null,t=Ze(t),t!==null){var l=nu(t);if(l===null)t=null;else{var e=l.tag;if(e===13){if(t=Y0(l),t!==null)return t;t=null}else if(e===31){if(t=j0(l),t!==null)return t;t=null}else if(e===3){if(l.stateNode.current.memoizedState.isDehydrated)return l.tag===3?l.stateNode.containerInfo:null;t=null}else l!==t&&(t=null)}}return Hi=t,null}function x1(t){switch(t){case"beforetoggle":case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"seeked":case"submit":case"toggle":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"fullscreenerror":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 2;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"resize":case"scroll":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 8;case"message":switch(Vh()){case Z0:return 2;case K0:return 8;case ri:case Zh:return 32;case J0:return 268435456;default:return 32}default:return 32}}var oo=!1,Ce=null,De=null,Ue=null,eu=new Map,au=new Map,ge=[],Cy="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");function U0(t,l){switch(t){case"focusin":case"focusout":Ce=null;break;case"dragenter":case"dragleave":De=null;break;case"mouseover":case"mouseout":Ue=null;break;case"pointerover":case"pointerout":eu.delete(l.pointerId);break;case"gotpointercapture":case"lostpointercapture":au.delete(l.pointerId)}}function Tn(t,l,e,a,n,u){return t===null||t.nativeEvent!==u?(t={blockedOn:l,domEventName:e,eventSystemFlags:a,nativeEvent:u,targetContainers:[n]},l!==null&&(l=nn(l),l!==null&&R1(l)),t):(t.eventSystemFlags|=a,l=t.targetContainers,n!==null&&l.indexOf(n)===-1&&l.push(n),t)}function Dy(t,l,e,a,n){switch(l){case"focusin":return Ce=Tn(Ce,t,l,e,a,n),!0;case"dragenter":return De=Tn(De,t,l,e,a,n),!0;case"mouseover":return Ue=Tn(Ue,t,l,e,a,n),!0;case"pointerover":var u=n.pointerId;return eu.set(u,Tn(eu.get(u)||null,t,l,e,a,n)),!0;case"gotpointercapture":return u=n.pointerId,au.set(u,Tn(au.get(u)||null,t,l,e,a,n)),!0}return!1}function H1(t){var l=Ze(t.target);if(l!==null){var e=nu(l);if(e!==null){if(l=e.tag,l===13){if(l=Y0(e),l!==null){t.blockedOn=l,ns(t.priority,function(){D0(e)});return}}else if(l===31){if(l=j0(e),l!==null){t.blockedOn=l,ns(t.priority,function(){D0(e)});return}}else if(l===3&&e.stateNode.current.memoizedState.isDehydrated){t.blockedOn=e.tag===3?e.stateNode.containerInfo:null;return}}}t.blockedOn=null}function ii(t){if(t.blockedOn!==null)return!1;for(var l=t.targetContainers;0<l.length;){var e=fo(t.nativeEvent);if(e===null){e=t.nativeEvent;var a=new e.constructor(e.type,e);df=a,e.target.dispatchEvent(a),df=null}else return l=nn(e),l!==null&&R1(l),t.blockedOn=e,!1;l.shift()}return!0}function R0(t,l,e){ii(t)&&e.delete(l)}function Uy(){oo=!1,Ce!==null&&ii(Ce)&&(Ce=null),De!==null&&ii(De)&&(De=null),Ue!==null&&ii(Ue)&&(Ue=null),eu.forEach(R0),au.forEach(R0)}function Gu(t,l){t.blockedOn===l&&(t.blockedOn=null,oo||(oo=!0,pt.unstable_scheduleCallback(pt.unstable_NormalPriority,Uy)))}var Lu=null;function x0(t){Lu!==t&&(Lu=t,pt.unstable_scheduleCallback(pt.unstable_NormalPriority,function(){Lu===t&&(Lu=null);for(var l=0;l<t.length;l+=3){var e=t[l],a=t[l+1],n=t[l+2];if(typeof a!="function"){if(or(a||e)===null)continue;break}var u=nn(e);u!==null&&(t.splice(l,3),l-=3,Of(u,{pending:!0,data:n,method:e.method,action:a},a,n))}}))}function en(t){function l(f){return Gu(f,t)}Ce!==null&&Gu(Ce,t),De!==null&&Gu(De,t),Ue!==null&&Gu(Ue,t),eu.forEach(l),au.forEach(l);for(var e=0;e<ge.length;e++){var a=ge[e];a.blockedOn===t&&(a.blockedOn=null)}for(;0<ge.length&&(e=ge[0],e.blockedOn===null);)H1(e),e.blockedOn===null&&ge.shift();if(e=(t.ownerDocument||t).$$reactFormReplay,e!=null)for(a=0;a<e.length;a+=3){var n=e[a],u=e[a+1],i=n[Ft]||null;if(typeof u=="function")i||x0(e);else if(i){var c=null;if(u&&u.hasAttribute("formAction")){if(n=u,i=u[Ft]||null)c=i.formAction;else if(or(n)!==null)continue}else c=i.action;typeof c=="function"?e[a+1]=c:(e.splice(a,3),a-=3),x0(e)}}}function B1(){function t(u){u.canIntercept&&u.info==="react-transition"&&u.intercept({handler:function(){return new Promise(function(i){return n=i})},focusReset:"manual",scroll:"manual"})}function l(){n!==null&&(n(),n=null),a||setTimeout(e,20)}function e(){if(!a&&!navigation.transition){var u=navigation.currentEntry;u&&u.url!=null&&navigation.navigate(u.url,{state:u.getState(),info:"react-transition",history:"replace"})}}if(typeof navigation=="object"){var a=!1,n=null;return navigation.addEventListener("navigate",t),navigation.addEventListener("navigatesuccess",l),navigation.addEventListener("navigateerror",l),setTimeout(e,100),function(){a=!0,navigation.removeEventListener("navigate",t),navigation.removeEventListener("navigatesuccess",l),navigation.removeEventListener("navigateerror",l),n!==null&&(n(),n=null)}}}function rr(t){this._internalRoot=t}tc.prototype.render=rr.prototype.render=function(t){var l=this._internalRoot;if(l===null)throw Error(p(409));var e=l.current,a=ul();U1(e,a,t,l,null,null)};tc.prototype.unmount=rr.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var l=t.containerInfo;U1(t.current,2,null,t,null,null),$i(),l[an]=null}};function tc(t){this._internalRoot=t}tc.prototype.unstable_scheduleHydration=function(t){if(t){var l=P0();t={blockedOn:null,target:t,priority:l};for(var e=0;e<ge.length&&l!==0&&l<ge[e].priority;e++);ge.splice(e,0,t),e===0&&H1(t)}};var H0=B0.version;if(H0!=="19.3.1")throw Error(p(527,H0,"19.3.1"));K.findDOMNode=function(t){var l=t._reactInternals;if(l===void 0)throw typeof t.render=="function"?Error(p(188)):(t=Object.keys(t).join(","),Error(p(268,t)));return t=Rh(l),t=t!==null?G0(t):null,t=t===null?null:t.stateNode,t};var Ry={bundleType:0,version:"19.3.1",rendererPackageName:"react-dom",currentDispatcherRef:D,reconcilerVersion:"19.3.1"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"&&(zn=__REACT_DEVTOOLS_GLOBAL_HOOK__,!zn.isDisabled&&zn.supportsFiber))try{uu=zn.inject(Ry),al=zn}catch{}var zn;lc.createRoot=function(t,l){if(!q0(t))throw Error(p(299));var e=!1,a="",n=gm,u=ym,i=bm;return l!=null&&(l.unstable_strictMode===!0&&(e=!0),l.identifierPrefix!==void 0&&(a=l.identifierPrefix),l.onUncaughtError!==void 0&&(n=l.onUncaughtError),l.onCaughtError!==void 0&&(u=l.onCaughtError),l.onRecoverableError!==void 0&&(i=l.onRecoverableError)),l=C1(t,1,!1,null,null,e,a,null,n,u,i,B1),t[an]=l.current,lr(t),new rr(l)};lc.hydrateRoot=function(t,l,e){if(!q0(t))throw Error(p(299));var a=!1,n="",u=gm,i=ym,c=bm,f=null;return e!=null&&(e.unstable_strictMode===!0&&(a=!0),e.identifierPrefix!==void 0&&(n=e.identifierPrefix),e.onUncaughtError!==void 0&&(u=e.onUncaughtError),e.onCaughtError!==void 0&&(i=e.onCaughtError),e.onRecoverableError!==void 0&&(c=e.onRecoverableError),e.formState!==void 0&&(f=e.formState)),l=C1(t,1,!0,l,e??null,a,n,f,u,i,c,B1),l.context=D1(null),e=l.current,a=ul(),a=ho(a),n=Ne(a),n.callback=null,_e(e,n,a),e=a,l.current.lanes=e,cu(l,e),Vl(l),t[an]=l.current,lr(t),new tc(l)};lc.version="19.3.1"});var G1=Ml(($y,j1)=>{"use strict";function Y1(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Y1)}catch(t){console.error(t)}}Y1(),j1.exports=q1()});var X1=Ml(ec=>{"use strict";var xy=Symbol.for("react.transitional.element"),Hy=Symbol.for("react.fragment");function L1(t,l,e){var a=null;if(e!==void 0&&(a=""+e),l.key!==void 0&&(a=""+l.key),"key"in l){e={};for(var n in l)n!=="key"&&(e[n]=l[n])}else e=l;return l=e.ref,{$$typeof:xy,type:t,key:a,ref:l!==void 0?l:null,props:e}}ec.Fragment=Hy;ec.jsx=L1;ec.jsxs=L1});var Al=Ml((t2,Q1)=>{"use strict";Q1.exports=X1()});var $=Nt(fe(),1),eh=Nt(G1(),1),ah=Nt(Sc(),1);var ac=Nt(fe(),1);var sr={download:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5l5-5m-5-7v12"/></svg>',"layout-sidebar-right":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm11-2v16"/></svg>',"layout-list":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm0 10a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></svg>',subtitles:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM7 15h5m3 0h2m0-3h-3m-3 0h-1"/></svg>',moon:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3h.393a7.5 7.5 0 0 0 7.92 12.446A9 9 0 1 1 12 2.992z"/></svg>',sun:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0m-5 0h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7l-.7.7m0 11.4l.7.7m-12.1-.7l-.7.7"/></svg>',"device-desktop":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zm4 15h10m-8-4v4m6-4v4"/></svg>',search:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0m18 11l-6-6"/></svg>',plus:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v14m-7-7h14"/></svg>',"arrow-right":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14m-6 6l6-6m-6-6l6 6"/></svg>',"arrow-left":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12l6 6m-6-6l6-6"/></svg>',"chevron-down":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 9l6 6l6-6"/></svg>',"chevron-right":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m9 6l6 6l-6 6"/></svg>',x:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 6L6 18M6 6l12 12"/></svg>',check:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m5 12l5 5L20 7"/></svg>',"player-play":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4v16l13-8z"/></svg>',"player-pause":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zm8 0a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z"/></svg>',"rotate-clockwise":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5"/></svg>',folder:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2"/></svg>',"folder-open":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m5 19l2.757-7.351A1 1 0 0 1 8.693 11H21a1 1 0 0 1 .986 1.164l-.996 5.211A2 2 0 0 1 19.026 19za2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v2"/></svg>',settings:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 0 0-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 0 0-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 0 0-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 0 0-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 0 0 1.066-2.573c-.94-1.543.826-3.31 2.37-2.37c1 .608 2.296.07 2.572-1.065"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0-6 0"/></g></svg>',link:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m9 15l6-6m-4-3l.463-.536a5 5 0 0 1 7.071 7.072L18 13m-5 5l-.397.534a5.07 5.07 0 0 1-7.127 0a4.97 4.97 0 0 1 0-7.071L6 11"/></svg>',"external-link":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6m-7 1l9-9m-5 0h5v5"/></svg>',dots:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/></svg>',trash:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7h16m-10 4v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/></svg>',"alert-circle":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-4v4m0 4h.01"/></svg>',language:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M9 6.371C9 10.789 6.761 13 4 13m0-6.629h7"/><path d="M5 9c0 2.144 2.252 3.908 6 4m1 7l4-9l4 9m-.9-2h-6.2M6.694 3l.793.582"/></g></svg>',clock:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0"/><path d="M12 7v5l3 3"/></g></svg>',copy:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M7 9.667A2.667 2.667 0 0 1 9.667 7h8.666A2.667 2.667 0 0 1 21 9.667v8.666A2.667 2.667 0 0 1 18.333 21H9.667A2.667 2.667 0 0 1 7 18.333z"/><path d="M4.012 16.737A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.158.385 1.5 1"/></g></svg>',"loader-2":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3a9 9 0 1 0 9 9"/></svg>',"adjustments-horizontal":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 6h8m4 0h4M6 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0m-2 0h2m4 0h10m-5 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 18h11m4 0h1"/></svg>',pencil:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 20h4L18.5 9.5a2.828 2.828 0 1 0-4-4L4 16zm9.5-13.5l4 4"/></svg>',"circle-check":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0"/><path d="m9 12l2 2l4-4"/></g></svg>',"circle-x":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0m7-2l4 4m0-4l-4 4"/></svg>',volume:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 8a5 5 0 0 1 0 8m2.7-11a9 9 0 0 1 0 14M6 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h2l3.5-4.5A.8.8 0 0 1 11 5v14a.8.8 0 0 1-1.5.5z"/></svg>',maximize:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V6a2 2 0 0 1 2-2h2M4 16v2a2 2 0 0 0 2 2h2m8-16h2a2 2 0 0 1 2 2v2m-4 12h2a2 2 0 0 0 2-2v-2"/></svg>',"arrow-up-right":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 7L7 17M8 7h9v9"/></svg>',"info-circle":'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg>',eye:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0-4 0"/><path d="M21 12q-3.6 6-9 6t-9-6q3.6-6 9-6t9 6"/></g></svg>'};var St=Nt(Al(),1);function qt({name:t,size:l=18,...e}){return(0,St.jsx)("span",{className:"icon","data-icon":t,style:{width:l,height:l},"aria-hidden":"true",dangerouslySetInnerHTML:{__html:sr[t]||sr["info-circle"]},...e})}function V1({small:t=!1}){return(0,St.jsxs)("span",{className:"brand "+(t?"brand-small":""),children:[(0,St.jsx)("span",{className:"desktop-mark",children:(0,St.jsx)(qt,{name:"download",size:18})}),(0,St.jsx)("strong",{children:"\u5373\u5F71"})]})}function sn({icon:t,label:l,onClick:e,...a}){return(0,St.jsx)("button",{className:"icon-button","aria-label":l,title:l,onClick:e,...a,children:(0,St.jsx)(qt,{name:t})})}function dn({icon:t,children:l,className:e="",...a}){return(0,St.jsxs)("button",{className:"button "+e,...a,children:[t&&(0,St.jsx)(qt,{name:t,size:17}),(0,St.jsx)("span",{children:l})]})}function Z1({title:t,children:l,onClose:e,actions:a}){let n=(0,ac.useRef)(null);(0,ac.useEffect)(()=>{let i=document.activeElement;return n.current?.querySelector("button")?.focus(),()=>i?.focus?.()},[]);function u(i){if(i.key==="Escape"&&(i.stopPropagation(),e()),i.key!=="Tab")return;let c=[...n.current.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)")],f=c[0],s=c.at(-1);i.shiftKey&&document.activeElement===f?(i.preventDefault(),s?.focus()):!i.shiftKey&&document.activeElement===s&&(i.preventDefault(),f?.focus())}return(0,St.jsx)("div",{className:"modal-backdrop",onMouseDown:i=>{i.target===i.currentTarget&&e()},children:(0,St.jsxs)("section",{ref:n,className:"modal",role:"dialog","aria-modal":"true","aria-label":t,onKeyDown:u,children:[(0,St.jsxs)("div",{className:"modal-heading",children:[(0,St.jsx)("h2",{children:t}),(0,St.jsx)(sn,{icon:"x",label:"\u5173\u95ED\u5BF9\u8BDD\u6846",onClick:e})]}),(0,St.jsx)("div",{className:"modal-body",children:l}),(0,St.jsx)("div",{className:"modal-actions",children:a})]})})}async function pl(t,l={}){let e=await chrome.runtime.sendMessage({target:"background",action:t,data:l});if(!e?.ok)throw Error(e?.error||"\u63D2\u4EF6\u672A\u8FD4\u56DE\u7ED3\u679C\uFF0C\u8BF7\u5237\u65B0\u4FA7\u8FB9\u680F\u540E\u91CD\u8BD5\u3002");return e.data}
var By = /\.(mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i,
  qy = /\.(mp3|m4a|wav|ogg|flac|aac)$/i;
function Yy(t, l = "视频") {
  let e = String(t || l)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 130);
  return (e || (e = l), /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(e) && (e = "即影-" + e), e);
}
function dr(t) {
  let l;
  try {
    l = new URL(String(t).trim());
  } catch {
    throw Error("请输入完整的 http 或 https 媒体链接。");
  }
  if (!["https:", "http:"].includes(l.protocol)) throw Error("仅支持 http 或 https 链接。");
  return l.href;
}
function K1(t) {
  let l = new URL(dr(t));
  if (!By.test(l.pathname))
    throw Error("无法识别该媒体直链，请尝试读取当前网页中的视频。");
  return {
    url: l.href,
    title: Yy(decodeURIComponent(l.pathname.split("/").pop() || "视频")),
    kind: qy.test(l.pathname) ? "audio" : "video",
    quality: "原始资源",
  };
}
function Ol(t) {
  return !Number.isFinite(t) || t < 0
    ? "大小未知"
    : t < 1024
      ? t + " B"
      : t < 1024 ** 2
        ? (t / 1024).toFixed(1) + " KB"
        : t >= 1024 ** 3
          ? (t / 1024 ** 3).toFixed(1) + " GB"
          : (t / 1024 ** 2).toFixed(1) + " MB";
}
var mr = {
    queued: "等待处理",
    running: "正在处理",
    downloading: "正在下载",
    paused: "已暂停",
    completed: "已完成",
    failed: "处理失败",
    cancelled: "已取消",
    interrupted: "任务中断",
  },
  hr = { fetch: "正在下载媒体", render: "正在合并音画", export: "正在保存文件" };
function vr(t) {
  return [1, 2, 4, 8].includes(Number(t)) ? Number(t) : 8;
}
function J1(t = navigator.userAgent) {
  return /\bEdg\//.test(t) ? "edge://settings/downloads" : "chrome://settings/downloads";
}
var Rt = Nt(fe(), 1);
var gr = Nt(fe(), 1);
var sa = Nt(Al(), 1);
function nc({ url: t }) {
  let [l, e] = (0, gr.useState)(""),
    [a, n] = (0, gr.useState)(""),
    u = /^https?:\/\//i.test(t || "") && l !== t,
    i = u && a !== t;
  return (0, sa.jsxs)("span", {
    className: "media-thumbnail",
    "data-loaded": !!u && a === t,
    "data-loading": i,
    children: [
      i
        ? (0, sa.jsx)("span", {
            className: "skeleton thumbnail-skeleton",
            role: "img",
            "aria-label": "正在加载封面",
          })
        : !u &&
          (0, sa.jsx)("span", {
            role: "img",
            "aria-label": "暂无缩略图",
            children: (0, sa.jsx)(qt, { name: "player-play", size: 15 }),
          }),
      u &&
        (0, sa.jsx)(
          "img",
          {
            src: t,
            referrerPolicy: "no-referrer",
            alt: "视频封面",
            style: { opacity: a === t ? 1 : 0 },
            onLoad: () => n(t),
            onError: () => e(t),
          },
          t,
        ),
    ],
  });
}
function k1(t) {
  return new Promise((l, e) => {
    let a = document.createElement("video"),
      n = URL.createObjectURL(t),
      u = (c, f) => {
        (clearTimeout(i),
          (a.onloadedmetadata = null),
          (a.onerror = null),
          a.removeAttribute("src"),
          a.load(),
          URL.revokeObjectURL(n),
          c(f));
      },
      i = setTimeout(() => u(e, Error("视频元数据读取超时。")), 7e3);
    ((a.onloadedmetadata = () =>
      a.videoWidth && a.videoHeight
        ? u(l, { width: a.videoWidth, height: a.videoHeight })
        : u(e, Error("文件没有可读取的视频尺寸。"))),
      (a.onerror = () => u(e, Error("浏览器无法读取此视频的尺寸。"))),
      (a.preload = "metadata"),
      (a.src = n));
  });
}
var yr;
function jy() {
  return (
    yr ||
      (yr = new Promise((t, l) => {
        let e = indexedDB.open("jiying-independent-v1", 1);
        ((e.onupgradeneeded = () => {
          (e.result.createObjectStore("tasks", { keyPath: "id" }),
            e.result.createObjectStore("assets", { keyPath: "id" }));
        }),
          (e.onsuccess = () => t(e.result)),
          (e.onerror = () => l(e.error)));
      })),
    yr
  );
}
async function W1(t, l) {
  let e = await jy();
  return new Promise((a, n) => {
    let u = e.transaction("tasks", "readwrite"),
      i = u.objectStore("tasks"),
      c,
      f = i.get(t);
    ((f.onsuccess = () => {
      f.result &&
        ((c = { ...f.result, ...(typeof l == "function" ? l(f.result) : l), updatedAt: Date.now() }),
        i.put(c));
    }),
      (u.oncomplete = () => a(c)),
      (u.onabort = u.onerror = () => n(u.error || Error("任务状态保存失败。"))));
  });
}
function F1(t, l = Date.now()) {
  let e = t.status === "completed",
    a = ["running", "downloading", "paused"].includes(t.status),
    n = t.kind === "mux" ? t.status === "running" && t.phase === "fetch" : t.status === "downloading",
    u = e && t.localFile?.bytes>0 ? t.localFile.bytes : t.totalBytes > 0 ? t.totalBytes : Math.max(0, t.expectedBytes || 0),
    i = Math.max(0, t.bytesReceived || 0),
    c =
      n ||
      t.status === "paused" ||
      (t.kind === "mux" && t.phase === "export" && t.status === "downloading"),
    f = e ? 1 : c ? (Number.isFinite(t.progress) ? t.progress : u > 0 ? i / u : null) : null,
    s = f === null ? null : Math.min(e ? 100 : 99, Math.max(0, Math.round(f * 100))),
    v = (n && l - (t.speedAt || 0) < 6e3 && t.speedBytesPerSecond) || 0,
    g = u > i && v > 0 ? Math.ceil((u - i) / v) : 0,
    r =
      g > 0
        ? "约 " + (g >= 60 ? Math.floor(g / 60) + "分" : "") + (g % 60 || g < 60 ? (g % 60) + "秒" : "")
        : "";
  return {
    label:
      t.kind === "batch" && t.status === "running" ? "正在解析" :
      t.kind === "mux" && t.phase === "export" && t.status === "downloading"
        ? hr.export
        : t.status === "running"
          ? hr[t.phase] || mr.running
          : mr[t.status] || t.status,
    percent: s,
    active: a,
    transferring: n,
    speed: v > 0 ? Ol(v) + "/s" : "",
    eta: r,
    size: e
      ? u > 0
        ? Ol(u)
        : i > 0
          ? Ol(i)
          : ""
      : u > 0
        ? Ol(Math.min(i, u)) + " / " + Ol(u)
        : i > 0
          ? "已传输 " + Ol(i)
          : "",
  };
}
var w = Nt(Al(), 1);
function taskDate(value) {
  const date=new Date(value);
  if(!Number.isFinite(date.getTime()) || !value)return {day:"日期未知",clock:"",label:"日期未知"};
  const pad=n=>String(n).padStart(2,"0");
  const day=date.getFullYear()+"-"+pad(date.getMonth()+1)+"-"+pad(date.getDate());
  const now=new Date(),today=now.toDateString();
  now.setDate(now.getDate()-1);
  const prefix=date.toDateString()===today?"今天 · ":date.toDateString()===now.toDateString()?"昨天 · ":"";
  return {day,label:prefix+day,clock:pad(date.getHours())+":"+pad(date.getMinutes()),iso:date.toISOString()};
}
function Ly({ task: t, inspection }) {
  let l = F1(t);
  const file=t.localFile?.state;
  const progressRef=globalThis.JiyingMotion.useProgress(Rt,t.id,l.active?l.percent:null);
  return (0, w.jsxs)("div", {
    className: "single-task-state " + t.status,
    children: [
      (0, w.jsxs)("span", {
        children: [
          t.status === "completed" && (0, w.jsx)(qt, { name: "circle-check", size: 14 }),
          " ",
          inspection && !inspection.warning ? "上次处理失败，可重试" : l.label,
          t.status==="completed" && (0,w.jsx)("small",{className:"jy-file-state","data-state":file,
            children:t.kind==="engine"?"本机导出":file==="present"?"本机已有":file==="missing"?"原位置已无文件":"文件状态未知"}),
        ],
      }),
      l.active && l.percent !== null && (0, w.jsxs)("small", { children: [l.percent, "%"] }),
      l.active &&
        (0, w.jsx)("div", {
          className: "progress-track" + (l.percent === null ? " is-indeterminate" : ""),
          role: "progressbar",
          "aria-label": l.label,
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-valuenow": l.percent ?? void 0,
          children: (0, w.jsx)("i", {
            ref:progressRef,
            style: l.percent === null ? void 0 : { transform: `scaleX(${l.percent / 100})` },
          }),
        }),
      t.status==="completed" && l.size && (0,w.jsx)("small",{className:"jy-file-size",children:l.size}),
      t.status!=="completed" && (l.size || l.speed) &&
        (0, w.jsxs)("div", {
          className: "task-transfer-line",
          children: [
            (0, w.jsx)("span", { children: l.size }),
            l.speed && (0, w.jsx)("span", { "aria-label": "下载速度", children: l.speed }),
          ],
        }),
      l.eta && (0, w.jsxs)("span", { className: "real-task-note", children: ["剩余", l.eta] }),
      t.note && l.active && (0, w.jsx)("span", { className: "real-task-note", children: t.note }),
      t.error && !inspection && (0, w.jsx)("p", { className: "real-task-error", role: "alert", children: t.error }),
      inspection && (0,w.jsx)("p",{className:inspection.warning?"real-task-error":"real-task-note",
        role:"status",children:inspection.message}),
    ],
  });
}
function br({ history = false, browseHistory, driveCounts, viewDrive, goParse: t, tasks: l, refresh: e, notify: a, error: n, loading: u, filter:i, setFilter:c, query:f, setQuery:s }) {
  const [inspection,setInspection]=Rt.useState(null);
  const searchRef=Rt.useRef(null);
  let [v, g] = (0, Rt.useState)(null),
    [r, m] = (0, Rt.useState)(null),
    [E, S] = (0, Rt.useState)(!1),
    [M, d] = (0, Rt.useState)(""),
    [o, h] = (0, Rt.useState)(null),
    [y, z] = (0, Rt.useState)({}),
    R = (0, Rt.useRef)(null),
    N = (0, Rt.useRef)(!1);
  ((0, Rt.useEffect)(() => {
    let T = (b) => {
        b.target.closest("[data-menu]") || g(null);
      },
      B = (b) => {
        b.key === "Escape" && v && (g(null), R.current?.focus());
      };
    return (
      document.addEventListener("pointerdown", T),
      document.addEventListener("keydown", B),
      () => {
        (document.removeEventListener("pointerdown", T), document.removeEventListener("keydown", B));
      }
    );
  }, [v]),
    (0, Rt.useEffect)(() => {
      let T = () => g(null);
      return (
        document.addEventListener("scroll", T, !0),
        window.addEventListener("resize", T),
        () => {
          (document.removeEventListener("scroll", T, !0), window.removeEventListener("resize", T));
        }
      );
    }, []),
    (0, Rt.useLayoutEffect)(() => {
      if (!v) return;
      const B = R.current, T = B?.closest(".row-menu")?.querySelector('[role="menu"]');
      if (!T || !B || !B.closest('.panel-page[data-active=true]')) return;
      // 顶层弹出菜单不受列表项进场动画、滚动裁切和父层 transform 的影响。
      if (typeof T.showPopover==="function" && !T.matches(":popover-open")) T.showPopover();
      let b = B.closest(".single-panel-scroll").getBoundingClientRect(),
        V = B.getBoundingClientRect(),
        st = T.offsetHeight,
        _ = T.offsetWidth,
        Y = V.top - st - 6,
        gt = V.bottom + 6,
        fl = Math.max(b.top + 4, Math.min(Y >= b.top + 4 ? Y : gt, b.bottom - st - 4)),
        mn = Math.max(b.left + 4, Math.min(V.right - _, b.right - _ - 4));
      (z((Zl) => ({ ...Zl, top: fl, left: mn })),
        T.querySelector("button")?.focus({ preventScroll: !0 }));
    }, [v]));
  async function O(T, B) {
    if (!N.current) {
      if(B==="check-bili" || inspection?.id===T.id)setInspection(null);
      ((N.current = !0), h(T.id), d(""));
      try {
        let b = await pl("control", { id: T.id, action: B });
        if(B==="check-bili" && b?.message)setInspection({id:T.id,...b});
        if (B.startsWith("delete") && Array.isArray(b))
          for (let V of b)
            for (let st of Object.keys(localStorage))
              st.startsWith("draft:" + V + ":") && localStorage.removeItem(st);
        (m(null), await e());
      } catch (b) {
        B.startsWith("delete") ? d(b.message) : a(b.message, !0);
      } finally {
        ((N.current = !1), h(null), g(null));
      }
    }
  }
  async function X(T, B) {
    let b = T.target.files?.[0];
    if (((T.target.value = ""), !!b))
      try {
        if (B.totalBytes > 0 && b.size !== B.totalBytes)
          throw Error("文件大小与此任务不符，请选择原下载文件。");
        if (Number.isInteger(B.downloadId)) {
          let [V] = await chrome.downloads.search({ id: B.downloadId });
          if (V?.filename && V.filename.split(/[\\/]/).pop() !== b.name)
            throw Error("请选取这条记录对应的原文件。");
        }
        (await W1(B.id, await k1(b)), await e(), a("已补充分辨率。"));
      } catch (V) {
        a(V.message, !0);
      }
  }
  function U(T, B) {
    let b = B.currentTarget.closest(".single-panel-scroll").getBoundingClientRect(),
      V = B.currentTarget.getBoundingClientRect();
    ((R.current = B.currentTarget),
      z({
        position: "fixed",
        top: V.top,
        left: Math.max(b.left + 4, V.right - 190),
        width: 190,
        maxHeight: b.height - 8,
      }),
      g(v === T.id ? null : T.id));
  }
  function ft(T) {
    let B = [...T.currentTarget.querySelectorAll("button:not(:disabled)")];
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(T.key)) {
      T.preventDefault();
      let b = B.indexOf(document.activeElement),
        V =
          T.key === "Home"
            ? 0
            : T.key === "End"
              ? B.length - 1
              : (b + (T.key === "ArrowDown" ? 1 : -1) + B.length) % B.length;
      B[V]?.focus({ preventScroll: !0 });
    }
  }
  const search=f.trim().toLowerCase();
  let Sl = l.filter(
    (T) =>
      (i === "all" ||
        (i === "failed" && ["failed","interrupted","cancelled"].includes(T.status)) ||
        (i === "active" && ["queued", "running", "downloading", "paused"].includes(T.status)) ||
        (i === "done" && T.status === "completed")) &&
      (!search || [T.title,T.localFile?.name,T.batchTitle,T.folder,taskDate(T.createdAt).day].some(value=>String(value||"").toLowerCase().includes(search))),
  );
  return (0, w.jsxs)("section", {
    children: [
      (0, w.jsxs)("div", {
        className: "single-view-heading",
        children: [
          (0, w.jsxs)("div", {
            className: "queue-heading",
            children: [
              (0, w.jsx)("h2", { children: history?"下载记录":"传输队列" }),
              (0, w.jsxs)("span", { children: ["共 ", Sl.length, " 项"] }),
            ],
          }),
          (0,w.jsxs)("div",{className:"jy-queue-shortcuts",children:[
            (0,w.jsxs)("button",{type:"button",className:"jy-queue-link",onClick:browseHistory,
              "aria-label":history?"返回队列":"下载记录",children:[
                (0,w.jsx)(globalThis.JiyingWorkspace.Icon,{React:Rt,name:history?"back":"history",size:16}),
                history?"返回队列":"下载记录"]}),
            (0, w.jsx)(sn, { icon: "rotate-clockwise", label: "刷新任务", onClick: e, disabled: u }),
          ]}),
        ],
      }),
      (0, w.jsx)("div", {
        className: "single-filter",
        role:"group","aria-label":"筛选传输任务",
        style:{"--filter-index":i==="active"||i==="failed"?1:i==="done"?2:0},
        children: [
          ["all", "全部"],
          history ? ["failed","未完成"] : ["active", "进行中"],
          ["done", "已完成"],
        ].map(([T, B]) =>
          (0, w.jsx)(
            "button",
            { className: i === T ? "selected" : "", "aria-pressed":i===T, onClick: () => c(T), children: B },
            T,
          ),
        ),
      }),
      (0, w.jsxs)("div", {
        className: "search-field single-search",
        onClick:()=>searchRef.current?.focus(),
        children: [
          (0, w.jsx)(qt, { name: "search", size: 16 }),
          (0, w.jsx)("input", {
            "aria-label": "搜索任务",
            ref:searchRef,
            onKeyDown:event=>{if(event.key==="Escape" && !event.nativeEvent.isComposing)s("");},
            value: f,
            onChange: (T) => s(T.target.value),
            placeholder: "搜索任务、文件名或日期",
          }),
          f && (0,w.jsx)(sn,{icon:"x",label:"清空搜索",onClick:()=>{s("");searchRef.current?.focus();}}),
        ],
      }),
      !!driveCounts?.total && (0,w.jsx)("button",{className:"jy-enqueue-all",onClick:viewDrive,
        children:"网盘传输 · "+(driveCounts.active?driveCounts.active+" 项进行中":driveCounts.total+" 条记录")+" ›"}),
      (0,w.jsx)(globalThis.JiyingWorkspace.QueueTools,{React:Rt,rows:Sl,send:pl,refresh:e,notify:a,history,confirmDialog:Z1}),
      n && (0, w.jsx)("p", { className: "inline-error", role: "alert", children: n }),
      u && !l.length
        ? (0, w.jsx)("div", {
            className: "single-skeleton queue-placeholder",
            role: "status",
            "aria-label": "正在读取任务",
            children: [1, 2, 3].map((T) =>
              (0, w.jsxs)(
                "div",
                {
                  className: "placeholder-task",
                  "aria-hidden": "true",
                  children: [
                    (0, w.jsx)("i", { className: "skeleton placeholder-task-cover" }),
                    (0, w.jsxs)("div", {
                      children: [
                        (0, w.jsx)("i", { className: "skeleton placeholder-task-title" }),
                        (0, w.jsx)("i", { className: "skeleton placeholder-task-meta" }),
                        (0, w.jsx)("i", { className: "skeleton placeholder-task-progress" }),
                      ],
                    }),
                  ],
                },
                T,
              ),
            ),
          })
        : Sl.length === 0
          ? (0, w.jsxs)("div", {
              className: "empty-state",
              children: [
                (0, w.jsx)(qt, { name: "layout-list", size: 26 }),
                (0, w.jsx)("h3", { children: l.length ? "没有匹配的任务" : history ? "暂无下载记录" : "队列空空如也" }),
                (0, w.jsx)("p", {
                  children: l.length ? "试试其他筛选条件。" : "解析链接后，任务会出现在这里。",
                }),
                !l.length && (0, w.jsx)(dn, { onClick: t, children: "去解析" }),
              ],
            })
          : Sl.flatMap((T,index) => {
              const date=taskDate(T.createdAt);
              const first=!index || taskDate(Sl[index-1].createdAt).day!==date.day;
              return [
              first && (0,w.jsx)("h3",{className:"jy-task-day",children:date.label},"day-"+T.id),
              (0, w.jsxs)(
                "article",
                {
                  className: "single-task",
                  children: [
                    (0, w.jsxs)("div", {
                      className: "real-task-title",
                      children: [
                        (0, w.jsx)(nc, { url: T.poster }),
                        (0, w.jsxs)("div", {
                          children: [
                            (0, w.jsx)("h3", { children: T.title }),
                            (0, w.jsxs)("p", {
                              children: [
                                T.batchIndex && (0,w.jsx)("span",{className:"jy-batch-index",children:"#"+T.batchIndex+" · "}),
                                T.localTool ? "本地"+T.localTool : T.kind === "engine" ? (T.clip?"引擎截取":T.mediaType==="audio"?"引擎音频":"桌面引擎") : T.mediaType === "audio" ? "音频下载" : T.parameters?.clip ? "视频截取" : T.kind === "mux" ? "音画合并" : "视频下载",
                                (0, w.jsxs)("span", {
                                  children: [
                                    " \xB7 ",
                                    T.mediaType === "audio" ? T.format || /\.(m4a|aac|mp3|flac|wav|ogg)$/i.exec(T.title||"")?.[1]?.toUpperCase() || "原始音频" : T.width && T.height
                                      ? T.width + "\xD7" + T.height
                                      : T.height
                                        ? T.height + "p"
                                        : /^\d+p$/i.test(T.format || "")
                                          ? T.format
                                          : T.kind==="engine" ? T.format || "原始画质"
                                          : T.kind==="batch" ? "待解析" : T.format || "分辨率未记录",
                                  ],
                                }),
                                date.clock && (0,w.jsx)("time",{dateTime:date.iso,title:"创建于 "+date.day+" "+date.clock,
                                  "aria-label":"创建于 "+date.day+" "+date.clock,children:date.clock}),
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                    (0, w.jsx)(Ly, { task: T, inspection:inspection?.id===T.id &&
                      ["failed","interrupted"].includes(T.status) ? inspection : null }),
                    (0, w.jsxs)("div", {
                      className: "single-task-actions",
                      children: [
                        T.status === "completed" && T.localFile?.state==="missing" && (T.parameters || T.url)
                          ? (0,w.jsx)("button",{className:"text-button",disabled:!!o,onClick:()=>O(T,"redownload"),children:"重新下载"})
                          : T.status === "completed" && (T.kind==="engine" || T.localFile?.state==="present")
                          ? (0, w.jsx)("button", {
                              className: "text-button",
                              onClick: () => O(T, "show"),
                              children: "显示文件",
                            })
                          : ["batch","download"].includes(T.kind) && T.status === "paused"
                            ? (0, w.jsx)("button", {
                                className: "text-button",
                                onClick: () => O(T, "resume"),
                                children: "继续",
                              })
                            : ["failed", "interrupted", "cancelled"].includes(T.status)
                              ? (0, w.jsx)("button", {
                                  className: "text-button",
                                  onClick: () => O(T, "retry"),
                                  children: "重试",
                                })
                              : (T.kind === "download" && T.status === "downloading") || (T.kind === "batch" && ["queued","running"].includes(T.status))
                                ? (0, w.jsx)("button", {
                                    className: "text-button",
                                    onClick: () => O(T, "pause"),
                                    children: "暂停",
                                  })
                                : null,
                        T.parameters?.source==="bilibili" && ["failed","interrupted"].includes(T.status) &&
                          (0,w.jsx)("button",{
                            className:"text-button",disabled:!!o,
                            title:"检查同集同画质的轨道地址，验证通过后更新失效地址，不下载文件",
                            onClick:()=>O(T,"check-bili"),
                            children:o===T.id?"检查中…":"检查轨道"
                          }),
                        T.status === "completed" &&
                          T.kind!=="engine" && !T.height && T.mediaType !== "audio" &&
                          (0, w.jsxs)("label", {
                            className: "text-button file-label",
                            children: [
                              "从原文件补读尺寸",
                              (0, w.jsx)("input", {
                                className: "visually-hidden",
                                type: "file",
                                accept: "video/*,.mkv",
                                onChange: (B) => X(B, T),
                              }),
                            ],
                          }),
                        (0, w.jsxs)("div", {
                          className: "row-menu",
                          "data-menu": !0,
                          children: [
                            (0, w.jsx)(sn, {
                              icon: "dots",
                              label: `任务操作：${T.title}`,
                              "aria-expanded": v === T.id,
                              onClick: (B) => U(T, B),
                            }),
                            v === T.id &&
                              (0, w.jsxs)("div", {
                                className: "dropdown-menu real-menu",
                                role: "menu",
                                popover: "manual",
                                style: {...y,margin:0,bottom:"auto",right:"auto"},
                                onKeyDown: ft,
                                children: [
                                  Number.isInteger(T.downloadId) && (["downloading","paused"].includes(T.status) || T.localFile?.state==="present") &&
                                    (0, w.jsx)("button", {
                                      role: "menuitem",
                                      onClick: () => O(T, "show"),
                                      children: "显示下载文件",
                                    }),
                                  ["queued", "running", "downloading", "paused"].includes(T.status)
                                    ? (0, w.jsx)("button", {
                                        role: "menuitem",
                                        onClick: () => O(T, "cancel"),
                                        children: "取消任务",
                                      })
                                    : (0, w.jsx)("button", {
                                        role: "menuitem",
                                        className: "danger-text",
                                        onClick: () => {
                                          (m(T), S(!1), d(""), g(null));
                                        },
                                        children: "清除记录\u2026",
                                      }),
                                  (0, w.jsx)("button", {
                                    role: "menuitem",
                                    onClick: () => g(null),
                                    children: "收起菜单",
                                  }),
                                ],
                              }),
                          ],
                        }),
                      ],
                    }),
                  ],
                },
                T.id,
              ),
              ];
            }),
      r &&
        (0, w.jsxs)(Z1, {
          title: "清除下载记录",
          onClose: () => {
            N.current || m(null);
          },
          actions: (0, w.jsxs)(w.Fragment, {
            children: [
              (0, w.jsx)(dn, { disabled: !!o, onClick: () => m(null), children: "取消" }),
              (0, w.jsx)(dn, {
                className: "danger",
                disabled: !!o,
                onClick: () => O(r, E ? "delete-video" : "delete"),
                children: o ? "正在处理\u2026" : E ? "删除视频和记录" : "仅清除记录",
              }),
            ],
          }),
          children: [
            (0, w.jsx)("p", { className: "delete-task-title", children: r.title }),
            (0, w.jsx)("p", { children: "仅清除即影中的记录，会保留本地视频。" }),
            r.status === "completed" &&
              r.localFile?.state==="present" &&
              (0, w.jsxs)("label", {
                className: "delete-file-choice",
                children: [
                  (0, w.jsx)("input", {
                    type: "checkbox",
                    checked: E,
                    disabled: !!o,
                    onChange: (T) => {
                      (S(T.target.checked), d(""));
                    },
                  }),
                  "同时删除本地视频",
                ],
              }),
            E &&
              (0, w.jsx)("p", {
                className: "delete-file-warning",
                children: "本地视频将被永久删除，无法恢复。",
              }),
            M && (0, w.jsx)("p", { className: "inline-error", role: "alert", children: M }),
          ],
        }),
    ],
  });
}
var Yt = Nt(fe(), 1);
function $1(t) {
  try {
    let l = new URL(t);
    return (
      (["x.com", "www.x.com", "mobile.x.com","m.x.com","twitter.com", "www.twitter.com", "mobile.twitter.com","m.twitter.com"].includes(
        l.hostname,
      ) &&
        l.pathname.match(/^\/(?:[\w]+\/status(?:es)?|i\/web\/status)\/(\d{1,20})(?:\/|$)/i)?.[1]) ||
      null
    );
  } catch {
    return null;
  }
}
function I1(t) {
  let l = (e) => parseInt(e.format) || Number(e.height) || 0;
  return t
    .filter((e) => !["audio", "音频"].includes(e.kind) || e.directAudio)
    .sort(
      (e, a) =>
        +!!a.downloadable - +!!e.downloadable ||
        (e.source==="x" && a.source==="x" ? (e.part||1)-(a.part||1) : 0) ||
        l(a) - l(e) ||
        (a.fps || 0) - (e.fps || 0) ||
        (a.bitrate || 0) - (e.bitrate || 0),
    );
}
function P1(t) {
  let l;
  try {
    l = new URL(t);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(l.protocol) || l.username || l.password || l.port) return null;
  let e;
  return (
    l.hostname === "youtu.be"
      ? (e = l.pathname.match(/^\/([\w-]+)\/?$/)?.[1])
      : [
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "music.youtube.com",
          "www.youtube-nocookie.com",
          "youtube-nocookie.com",
        ].includes(l.hostname) &&
        (e =
          l.pathname === "/watch"
            ? l.searchParams.get("v")
            : l.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]+)\/?$/)?.[1]),
    /^[\w-]{11}$/.test(e || "") ? e : null
  );
}
function th(t) {
  let l =
    String(t || "")
      .trim()
      .match(/https?:\/\/[^\s<>]+/g) || [];
  if (l.length !== 1) throw Error("请一次粘贴一个视频链接。");
  return l[0].replace(/[。，，；！？、）)\]】]+$/, "");
}
var C = Nt(Al(), 1);
function safeHttpsPoster(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw) return "";
  const normalized = raw.startsWith("//") ? "https:" + raw : raw.replace(/^http:\/\//i, "https://");
  return /^https:\/\//i.test(normalized) ? normalized : "";
}
function pr({ select: t, selectedUrl: l, invalidate: e, batch, audioOnly, options, notify, openPan, toolAccess, backgroundAll }) {
  const [importing,setImporting]=Yt.useState(false);
  const [loadingKind,setLoadingKind]=Yt.useState("single");
  const [intro,setIntro]=Yt.useState("");
  const [track,setTrack]=Yt.useState(0);
  const ui = globalThis.JiyingWorkspace;
  let [a, n] = (0, Yt.useState)({ items: [] }),
    [u, i] = (0, Yt.useState)(""),
    [c, f] = (0, Yt.useState)(!1),
    [s, v] = (0, Yt.useState)(""),
    g = (0, Yt.useRef)(null),
    r = (0, Yt.useRef)("live"),
    m = (0, Yt.useRef)(0),
    E = (0, Yt.useRef)(""),
    S = (0, Yt.useRef)(null),
    M = (0, Yt.useRef)(!1),
    d = (0, Yt.useRef)({ select: t, invalidate: e });
  d.current = { select: t, invalidate: e };
  const page=(0,Yt.useRef)(null);
  Yt.useImperativeHandle(toolAccess,()=>({text:u,busy:c || batch.busy,submit:value=>{R(value);N(value);}}));
  // 只结束本侧栏发起的读取，延迟送达的停止消息不能打断新的页面。
  function detach() {
    const previous=page.current;
    page.current=null;
    if (!previous?.sessionId) return Promise.resolve();
    return pl("sniff-stop",previous);
  }
  function beginScan() {
    if (!page.current) throw Error("当前页面已变化，请重新读取。");
    page.current.sessionId=crypto.randomUUID();
    return pl("sniff-start",page.current);
  }
  // 手工输入和读取当前页分开。切页只清空页面产生的候选资源，不清空用户的粘贴内容。
  function resetPage() {
    if (!page.current || r.current==="batch") return;
    detach().catch(()=>{});
    M.current=false;
    m.current++;
    r.current="draft";
    E.current="";
    h();i("");n({items:[]});v("");f(false);
  }
  let o = (0, Yt.useRef)(!1);
  function h() {
    ((S.current = null), (o.current = !1), setTrack(0), d.current.invalidate());
  }
  function y(b) {
    ((S.current = b.url), d.current.select(b.audioTracks?.length ? {...b, audioRate: b.audioRate ?? track} : b));
  }
  function z(b) {
    if (
      (E.current !== b.pageUrl &&
        (S.current && h(), (E.current = b.pageUrl), r.current === "live" && !b.enabled && i("")),
      (b = { ...b, items: I1(b.items) }),
      b.items.length && (M.current = !0),
      n(b),
      S.current && !b.items.some((V) => V.url === S.current && V.downloadable) && h(),
      !o.current)
    ) {
      const good = b.items.filter(st=>st.downloadable);
      const cap = Number(options.value.preferredQuality);
      let V = cap ? good.find(st=>globalThis.JiyingBatch.qualityHeight(st)<=cap) || good.at(-1) : good[0];
      V && V.url !== S.current && y(V);
    }
  }
  (0, Yt.useEffect)(() => {
    let b = !0,
      V = !1;
    async function st() {
      if (V || r.current !== "live" || document.visibilityState === "hidden") return;
      V = !0;
      let Y = m.current;
      try {
        const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
        if (!b || Y!==m.current || r.current!=="live") return;
        if (page.current && (tab?.id!==page.current.tabId || tab?.url!==page.current.pageUrl)) {resetPage();return;}
        let gt = await pl("sniff-status",tab?{windowId:tab.windowId,tabId:tab.id,pageUrl:tab.url}:{});
        if (b && Y===m.current && r.current==="live") {
          if (gt.enabled) page.current={tabId:gt.tabId,windowId:gt.windowId,pageUrl:gt.pageUrl,sessionId:gt.sessionId};
          else if (page.current) {resetPage();return;}
          z(gt);
        }
      } catch (gt) {
        b && Y === m.current && v(gt.message);
      } finally {
        V = !1;
      }
    }
    const activated=info=>{
      if (page.current?.windowId===info.windowId && page.current.tabId!==info.tabId) resetPage();
    };
    const changed=(id,delta)=>{
      if (page.current?.tabId===id && ((delta.url && delta.url!==page.current.pageUrl) ||
          (!delta.url && delta.status==="loading"))) resetPage();
    };
    const removed=id=>{if (page.current?.tabId===id) resetPage();};
    chrome.tabs.onActivated.addListener(activated);
    chrome.tabs.onUpdated.addListener(changed);
    chrome.tabs.onRemoved.addListener(removed);
    st();
    let _ = setInterval(st, 1200);
    return () => {
      chrome.tabs.onActivated.removeListener(activated);
      chrome.tabs.onUpdated.removeListener(changed);
      chrome.tabs.onRemoved.removeListener(removed);
      ((b = !1), clearInterval(_));
    };
  }, []);
  function R(b) {
    if (batch.busy) return;
    detach().catch(()=>{});
    if (!b.trim()) M.current=false;
    batch.clear();
    (m.current++, (r.current = "draft"), i(b), n({ items: [] }), v(""), f(!1), h());
  }
  async function N(b = u, V, expandList=false) {
    if (c || batch.busy) return;
    if (globalThis.JiyingBatch.onlyDrive(b)) return openPan(b);
    detach().catch(()=>{});
    if (!b.trim()) i("");
    const previous=a.playlist && expandList ? batch.rows : null;
    // 展开播放列表前先保留当前已解析单视频元数据，进入批量后可无损带入封面/画质/时长。
    const singleSnapshot=expandList && a.items?.length ? {
      title:a.title,
      poster:safeHttpsPoster(a.poster || a.items.find(item=>item.url===S.current)?.poster || a.items[0]?.poster || ""),
      items:a.items.map(item=>item.poster?{...item,poster:safeHttpsPoster(item.poster)||item.poster}:item),
      selectedUrl:S.current,
      duration:Number(a.items.find(item=>item.url===S.current)?.duration || a.items[0]?.duration || 0) || 0
    } : null;
    batch.clear();
    let st = ++m.current;
    ((M.current = !0), (r.current = "pending"), f(!0), v(""), h(), n({ items: [] }));
    try {
      const entries = globalThis.JiyingBatch.links(b);
      setLoadingKind(entries.length>1 || globalThis.JiyingBatch.playlistLink(b) && (!P1(entries[0]?.url) || expandList) ? "collection":"single");
      if (entries.length > 1) {
        r.current = "batch";
        const needsWeb = entries.some(row => !/\.(?:mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i.test(new URL(row.url).pathname));
        if (needsWeb && !(await chrome.permissions.request({origins:["http://*/*","https://*/*"]})))
          throw Error("需要网页访问权限才能解析所选作品。");
        if (st!==m.current) return;
        if(entries.some(row=>globalThis.JiyingBiliLists.parse(row.url))) {
          const merged=new Map();
          for(const entry of entries) {
            const list=globalThis.JiyingBiliLists.parse(entry.url);
            const group=list ? await pl("resolve-playlist",{url:list.href}) : {entries:[entry]};
            if(st!==m.current)return;
            if(group.truncated)throw Error((group.reason || "合集未读完。")+"请单独粘贴该合集进行选集。");
            for(const item of group.entries) {
              if(list || !merged.has(item.url))merged.set(item.url,item);
              if(merged.size>500)throw Error("展开合集后超过 500 条，请分批添加。");
            }
          }
          batch.start([...merged.values()],"批量下载",{collection:true});
        } else batch.start(entries, "批量下载", { collection: false, autoProbe: true, granted: true });
        return;
      }
      let _ = entries[0]?.url || (b.trim() ? dr(th(b.trim())) : ""),
        Y;
      if (_)
        try {
          Y = K1(_);
        } catch {}
      if (Y) {
        let Zl = {
          ...Y,
          directAudio: Y.kind === "audio",
          name: Y.title,
          format: (new URL(_).pathname.split(".").pop() || "媒体").toUpperCase(),
          downloadable: !0,
        };
        st === m.current && ((r.current = "direct"), z({ pageUrl: _, title: Y.title, items: [Zl] }));
        return;
      }
      if (_ && $1(_)) {
        if (
          !(await chrome.permissions.request({
            origins: ["https://cdn.syndication.twimg.com/*", "https://video.twimg.com/*"],
          }))
        )
          throw Error("需要允许读取公开帖子信息。");
        let Zl = await pl("resolve-x", { url: _ });
        st === m.current &&
          ((r.current = "direct"), z({ ...Zl, pageUrl: _ }), Zl.scanWarning && v(Zl.scanWarning));
        return;
      }
      if (!(await chrome.permissions.request({ origins: ["http://*/*", "https://*/*"] })))
        throw Error("需要允许访问网页才能解析媒体。");
      if (st !== m.current) return;
      let [gt] = await chrome.tabs.query({ active: !0, currentWindow: !0 }),
        fl = P1(_ || gt?.url);
      if (st!==m.current) return;
      if (!_) {
        if (!gt?.id || !/^https?:\/\//.test(gt.url||""))
          throw Error("请切换到包含视频的普通网页后再读取。");
        page.current={tabId:gt.id,windowId:gt.windowId,pageUrl:gt.url};
      }
      const playlistUrl=globalThis.JiyingBatch.playlistLink(_ || gt?.url);
      if (playlistUrl && (expandList || !fl)) {
        setLoadingKind("collection");
        const {entries,...playlist}=await pl("resolve-playlist",{url:playlistUrl});
        if (st!==m.current) return;
        if(page.current) {
          const [latest]=await chrome.tabs.query({active:true,currentWindow:true});
          if(st!==m.current)return;
          if(latest?.id!==gt.id || latest?.url!==gt.url){resetPage();return;}
        }
        r.current="batch";
        i(playlistUrl);
        n({items:[],playlist,current:fl});
        const initial=singleSnapshot && fl ? {...singleSnapshot,url:"https://www.youtube.com/watch?v="+fl} : null;
        batch.start(entries,playlist.heading || "YouTube 播放列表",{keep:!!previous,previous,collection:true,initial});
        return;
      }
      if (playlistUrl && fl && !_ && st===m.current) i(playlistUrl);
      const weiboPage=globalThis.JiyingWeibo.parse(gt?.url);
      const supportedPage = !!weiboPage || /^https?:\/\/(?:(?:www|m|c|v|v\.m|photo|player|old|np|geo)\.)?(?:kuaishou\.com|chenzhongtech\.com|gifshow\.com|ixigua\.com|toutiao\.com\/video|vimeo\.com|reddit\.com|redd\.it|dailymotion\.com|dai\.ly|bilibili\.com\/(?:s\/)?video)(?:\/|$)/i.test(gt?.url || "");
      if (_ || fl || supportedPage) {
        let Zl;
        try {
          Zl = await pl("resolve-source", {
            url: _ || (fl ? "https://www.youtube.com/watch?v=" + fl : gt.url),
            ...(V !== void 0 ? { hls: !0, title: V } : {}),
          });
        } catch (error) {
          if (weiboPage && !_ && st===m.current)i(gt.url);
          if (_ || weiboPage || !supportedPage || st !== m.current || /编号不符|未找到同一作品/.test(error.message)) throw error;
          const live = await beginScan();
          if (st === m.current) {r.current="live"; z(live); v(live.enabled?"公开信息不可用，已切换为读取当前页。":"页面已变化，请重新读取。");}
          return;
        }
        if (st===m.current && page.current) {
          const [latest]=await chrome.tabs.query({active:true,currentWindow:true});
          if(st!==m.current) return;
          if(latest?.id!==gt.id || latest?.url!==gt.url){resetPage();return;}
        }
        st === m.current && ((r.current = "direct"), z(Zl));
        return;
      }
      let mn = await beginScan();
      if(st===m.current) {
        r.current="live"; z(mn);
        if(!mn.enabled) v("当前网页发生变化，请重新读取。");
      }
    } catch (_) {
      if (st === m.current && previous) {
        r.current="batch";
        n(a);
        batch.start(previous,a.playlist?.heading || "YouTube 播放列表",{keep:true,previous,collection:true});
        v("重新读取失败，保留原来的选择。"+_.message);
      } else st === m.current && ((r.current = "draft"), v(_.message));
    } finally {
      st === m.current && f(!1);
    }
  }
  async function O() {
    const token=++m.current;
    r.current="draft";
    M.current=false;
    n({items:[]});h();v("");f(false);
    try {
      await detach();
    } catch (b) {
      if(token===m.current) v(b.message);
    }
  }
  let original="";
  if (s && u && !batch.rows.length) {
    try {
      const url=new URL(th(u));
      if (/^https?:$/.test(url.protocol) && !url.port && !url.username && !url.password &&
          (globalThis.JiyingWeibo.parse(url) || /^(?:(?:www|m|c|v|v\.m|photo)\.)?(?:kuaishou|chenzhongtech|gifshow|ixigua|toutiao)\.com$/.test(url.hostname)))
        original=url.href;
    } catch { /* 保留原始的解析错误。 */ }
  }
  let X = a.items,
    U = X.some((b) => b.pair || b.source),
    ft = U ? X.filter((b) => b.pair || b.source) : X,
    multiX = ft[0]?.source==="x" && ft.some(item=>item.part!==ft[0].part),
    Sl = U ? X.filter((b) => !ft.includes(b)) : [],
    T = (b) =>
      (0, C.jsxs)(
        "button",
        {
          type: "button",
          className: "extra-media",
          disabled: c,
          onClick: () => {
            (i(b.url), N(b.url, a.title || "点播视频"));
          },
          children: ["解析点播流 \xB7 ", b.name],
        },
        b.url,
      ),
    B = "";
  try {
    B = ft[0]?.source==="weibo" ? "微博" : new URL(a.pageUrl).hostname;
  } catch {}
  globalThis.JiyingMotion.useParse(Yt,g,M.current,batch.rows.length?"batch":X.length?(a.postAttempt||a.pageUrl||"result"):"");
  return (0, C.jsxs)("section", {
    className: "desktop-parse " + (M.current ? "has-result" : ""),
    children: [
      importing && (0,C.jsx)(ui.Importer,{React:Yt,initial:intro,notify,close:()=>setImporting(false),
        submit:value=>{setImporting(false);R(value);N(value);}}),
      (0, C.jsx)("h2", { children: "从网里，汲一勺光" }),
      (0, C.jsx)("p", { className: "subtitle", children: "粘贴作品、播放列表或多条链接，选择画质后下载。" }),
      (0, C.jsxs)("form", {
        className: "probe",
        "aria-busy": c,
        onDragOver:event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();},
        onDrop:async event=>{
          if(!event.dataTransfer.files.length)return;
          event.preventDefault();
          const file=event.dataTransfer.files[0];
          if(batch.busy || c)return;
          if(!/\.(txt|csv|m3u|url)$/i.test(file.name)||file.size>2097152)return notify("请拖入 2 MB 以内的链接文件。",true);
          try {
            const raw=await file.text();
            if(/^#EXT-X-/m.test(raw))return notify("请粘贴播放清单地址。",true);
            setIntro(raw);setImporting(true);
          }catch{notify("文件读取失败。",true);}
        },
        onSubmit: (b) => {
          (b.preventDefault(), N());
        },
        children: [
          (0, C.jsx)(qt, { name: "link", size: 16 }),
          (0, C.jsx)("input", {
            ref: g,
            "aria-label": "视频链接或当前页",
            "aria-invalid": !!s,
            placeholder: "粘贴链接或分享文案",
            value: u,
            disabled: batch.busy,
            onPaste: event => {
              const text=event.clipboardData.getData("text/plain");
              if (!text) return;
              const multi=(text.match(/https?:\/\//gi)||[]).length > 1;
              if (!multi && options.value.autoParse && /^https?:\/\//i.test(text.trim()) && !c) {
                event.preventDefault(); R(text.trim()); N(text.trim()); return;
              }
              if (multi || /[\r\n\t]/.test(text)) {
                event.preventDefault();
                const flat=text.replace(/[\r\n\t]+/g," ").replace(/\s{2,}/g," ").trim();
                // 粘贴多条链接时直接整框替换，避免把上一次残留单链混入新批次。
                if (multi) {
                  R(flat);
                  return;
                }
                const el=event.currentTarget;
                const start=el.selectionStart ?? 0, end=el.selectionEnd ?? u.length;
                if (!u || (start===0 && end===u.length)) {
                  R(flat);
                } else {
                  const head=u.slice(0,start), tail=u.slice(end);
                  const sepHead=head && !/\s$/.test(head) && flat ? " " : "";
                  const sepTail=tail && !/^\s/.test(tail) && flat ? " " : "";
                  R((head+sepHead+flat+sepTail+tail).trim());
                }
              }
            },
            onChange: (b) => R(b.target.value),
          }),
          u &&
            (0, C.jsx)("button", {
              className: "clear-source",
              type: "button",
              disabled: batch.busy,
              "aria-label": "清空链接",
              onClick: () => {
                (R(""), g.current?.focus());
              },
              children: (0, C.jsx)(qt, { name: "x", size: 14 }),
            }),
          (0, C.jsx)("button", {
            type: "submit",
            disabled: c || batch.busy || !!batch.rows.length,
            children: c ? "解析中\u2026" : batch.rows.length ? batch.rows.length+" 项" : !u.trim() ? "读取当前页" : X.length ? "重新解析" : "解析",
          }),
        ],
      }),
      !batch.rows.length && globalThis.JiyingBatch.playlistLink(u) && P1(globalThis.JiyingBatch.playlistLink(u)) &&
        (0,C.jsxs)("div",{className:"jy-parts jy-row jy-playlist-bar",children:[
          (0,C.jsxs)("span",{className:"jy-parts-copy",children:[
            (0,C.jsx)(qt,{name:"layout-list",size:14}),
            (0,C.jsx)("span",{children:"播放列表 · 默认解析当前视频"})
          ]}),
          (0,C.jsxs)("button",{type:"button",className:"jy-parts-action",disabled:c,onClick:()=>N(u,undefined,true),children:[
            "展开播放列表",
            (0,C.jsx)(qt,{name:"chevron-right",size:13})
          ]})
        ]}),
      !batch.rows.length && !s && !c && u.trim() && (() => {
        try {
          if(globalThis.JiyingBatch.onlyDrive(u))return (0,C.jsx)("p",{className:"jy-hint",children:"已识别网盘分享，点解析后查看文件。"});
          const parsed = globalThis.JiyingBatch.links(u);
          if (parsed.length > 1) {
            const rawTokens = (u.replace(/(?:[，；、。]|,\s*|;)(?=https?:\/\/)/gi, " ").match(/https?:\/\/[^\s<>"“”]+/gi) || []).length;
            const dup = Math.max(0, rawTokens - parsed.length);
            return (0,C.jsx)("div",{className:"jy-parts jy-row jy-link-hint",role:"status",children:
              (0,C.jsxs)("span",{className:"jy-parts-copy",children:[
                (0,C.jsx)(qt,{name:"layout-list",size:14}),
                (0,C.jsx)("span",{children:"已识别 "+parsed.length+" 条不重复链接，点“解析”进入批量模式"+(dup>0?"（已去重 "+dup+" 条）":"")})
              ]})});
          }
        } catch (err) {
          if (/500|网盘|用户名和密码|分 P 编号/.test(err?.message || "")) {
            return (0,C.jsx)("div",{className:"jy-parts jy-row jy-link-hint is-warn",role:"status",children:
              (0,C.jsxs)("span",{className:"jy-parts-copy",children:[
                (0,C.jsx)(qt,{name:"info-circle",size:14}),
                (0,C.jsx)("span",{children:err.message})
              ]})});
          }
        }
        return null;
      })(),
      s && (0, C.jsx)("p", { className: "inline-error", role: "alert", children: s }),
      u.trim() && !batch.rows.length && !c && (0,C.jsxs)("div",{className:"jy-parts jy-row jy-source-bar",children:[
        original ? (0,C.jsx)("button",{type:"button",onClick:()=>chrome.tabs.create({url:original}),children:"打开原作品"}) :
          (0,C.jsx)("span",{children:"使用其他网页的视频"}),
        (0,C.jsx)("button",{type:"button",disabled:c,onClick:()=>{i("");N("");},children:"读取当前页"})
      ]}),
      batch.rows.length > 0 && (0,C.jsx)(globalThis.JiyingBatch.List,{
        React:Yt, batch, backgroundAll, playlist:a.playlist,reload:()=>N(u,undefined,true),openOne:url=>{i(url);N(url);},
        close:()=>{
          if(a.parts?.length){
            const target=batch.currentRow?.url||a.pageUrl;
            const chosenUrl=batch.currentRow?.selectedUrl;
            batch.clear();
            if(target===a.pageUrl && X.length){
              r.current="direct";
              const matched=(chosenUrl && X.find(item=>item.url===chosenUrl && item.downloadable))
                || X.find(item=>item.downloadable);
              if(matched) y(matched);
              return;
            }
            i(target);N(target);
          }
          else if(a.current){N(u);}
          else R("");
        }
      }),
      c && (0,C.jsx)(ui.Skeleton,{React:Yt,kind:loadingKind},loadingKind),
      a.enabled &&
        (0, C.jsxs)("div", {
          className: "examples",
          children: [
            (0, C.jsx)("small", {
              children: a.scanWarning || (X.length ? B : "播放视频后，资源会出现在这里。"),
            }),
            (0, C.jsx)("button", { onClick: O, disabled: c, children: "结束读取" }),
          ],
        }),
      !batch.rows.length && a.parts?.length>1 && (() => {
        const currentIdx = a.parts.findIndex(part => part.current || part.url === a.pageUrl);
        const currentPart = currentIdx >= 0 ? a.parts[currentIdx] : null;
        return (0,C.jsxs)("section", {
          className:"jy-parts jy-bili-parts",
          children:[
            (0,C.jsxs)("div",{className:"jy-row jy-bili-head",children:[
              (0,C.jsxs)("div",{className:"jy-bili-title",children:[
                (0,C.jsx)("strong",{children:"B 站选集"}),
                (0,C.jsx)("span",{className:"jy-bili-count",children:currentIdx >= 0
                  ? "第 "+(currentIdx+1)+" / "+a.parts.length+" 集"
                  : "共 "+a.parts.length+" 集"})
              ]}),
              (0,C.jsxs)("button",{type:"button",className:"jy-parts-action",onClick:()=>{
                const activeItem = X.find(item => item.url === l) || ft[0];
                const initialUrl = currentPart?.url || a.pageUrl;
                const initial = initialUrl && X.length ? {
                  url: initialUrl,
                  title: a.title || currentPart?.title || "",
                  poster: safeHttpsPoster(activeItem?.poster || a.poster || currentPart?.poster || ft[0]?.poster || ""),
                  items: X.map(item => item.poster ? { ...item, poster: safeHttpsPoster(item.poster) || item.poster } : item),
                  selectedUrl: l,
                  duration: Number(activeItem?.duration || ft[0]?.duration || currentPart?.duration || 0) || 0
                } : null;
                h();
                batch.start(a.parts,"批量选集",{collection:true,initial});
              },children:[
                "批量选集",
                (0,C.jsx)(qt,{name:"chevron-right",size:13})
              ]})
            ]}),
            (0,C.jsx)("select",{"aria-label":"切换分集",value:currentPart?.url || a.pageUrl,onChange:event=>{
              const url=event.target.value; i(url); N(url);
            },children:a.parts.map(part=>(0,C.jsx)("option",{value:part.url,children:part.title},part.url))}),
            a.truncated && (0,C.jsx)("p",{className:"jy-hint",children:"仅展示前 500 集。"})
          ]
        });
      })(),
      !batch.rows.length && X.length > 0 &&
        (0, C.jsxs)("div", {
          className: "media-details",
          children: [
            (0, C.jsxs)("div", {
              className: "resolved-title",
              children: [
                (0, C.jsx)(nc, { url: safeHttpsPoster(X.find((b) => b.url === l)?.poster || a.poster || ft[0]?.poster || "") || X.find((b) => b.url === l)?.poster || a.poster || ft[0]?.poster }),
                (0, C.jsxs)("div", {
                  children: [
                    (0, C.jsx)("small", { children: B }),
                    (0, C.jsx)("h3", { title:a.title, children: a.title || "网页媒体" }),
                  ],
                }),
              ],
            }),
            (0, C.jsxs)("div", {
              className: "qualities",
              children: [
                (0, C.jsxs)("div", {
                  className: "qualities-head",
                  children: [
                    (0, C.jsx)("h3", { children: audioOnly ? "音轨" : U ? "画质" : "媒体资源" }),
                    (0, C.jsx)("span", {
                      children:
                        audioOnly ? "AAC · 保留原编码" : ft[0]?.pair || ft[0]?.hls
                          ? "下载后合并音画"
                          : ft[0]?.source === "youtube"
                            ? "已含音轨"
                            : "",
                    }),
                  ],
                }),
                ft[0]?.source === "bilibili" && ft[0]?.pair?.audio && (0,C.jsxs)("label",{
                  className:"jy-audio-only",children:[
                    (0,C.jsx)("input",{type:"checkbox",checked:audioOnly,onChange:event=>{
                      const original=ft.find(item=>item.url===l) || ft[0];
                      o.current=true;
                      y(event.target.checked ? {...original, audioOnly:true, format:"M4A",size:0,estimatedSize:original.audioSize} : original);
                    }}),
                    "仅下载原音轨（M4A）"
                  ]
                }),
                (0,C.jsx)(ui.Track,{React:Yt,item:ft.find(item=>item.url===l)||ft[0],rate:track,change:rate=>{
                  const original=ft.find(item=>item.url===l)||ft[0];
                  o.current=true;
                  setTrack(rate);
                  const size=original.audioTracks?.find(t=>t.rate===rate)?.size||original.audioSize;
                  y(audioOnly ? {...original,audioOnly:true,audioRate:rate,format:"M4A",size:0,estimatedSize:size} : {...original,audioRate:rate});
                }}),
                !audioOnly && (0, C.jsx)("fieldset", {
                  "aria-label": "下载画质",
                  children: ft.map((b) =>
                    b.protocol === "HLS" && !b.downloadable
                      ? T(b)
                      : (0, C.jsxs)(
                          "label",
                          {
                            className: "quality-line " + (b.downloadable ? "" : "limited"),
                            children: [
                              (0, C.jsx)("input", {
                                type: "radio",
                                name: "format",
                                checked: l === b.url,
                                disabled: !b.downloadable,
                                onChange: () => {
                                  ((o.current = !0), y(b));
                                },
                              }),
                              (0, C.jsx)("b", { children: b.format?.replace(/(\d)P/, "$1p") || "媒体" }),
                              (0, C.jsx)("span", {
                                className: "meaning",
                                title: b.name,
                                children: b.downloadable
                                  ? multiX
                                    ? "视频 "+b.part+(ft.find(item=>item.part===b.part)===b?" · 最高画质":"")
                                  : b.source==="weibo" && b.width && b.height
                                    ? b.width+" × "+b.height
                                  : b === ft[0] && b.height > 0
                                    ? "最高画质"
                                    : b.height >= 4320
                                      ? "8K"
                                      : b.is4k || b.height >= 2160
                                        ? "4K"
                                        : b.source === "x"
                                          ? (b.part > 1 ? "视频 " + b.part + " \xB7 " : "") +
                                            (b.width && b.height ? b.width + "\xD7" + b.height : "")
                                          : U
                                            ? ""
                                            : b.name
                                  : "暂不支持",
                              }),
                              (0, C.jsxs)("span", {
                                className: "bytes",
                                children: [
                                  b.estimatedSize && !b.size ? "约 " : "",
                                  Ol(b.size || b.estimatedSize),
                                ],
                              }),
                            ],
                          },
                          b.url,
                        ),
                  ),
                }),
                !audioOnly && U &&
                  ft.length === 1 &&
                  (0, C.jsx)("p", { className: "one-format", children: "当前来源可下载这一档画质。" }),
              ],
            }),
          ],
        }),
      Sl.length > 0 &&
        (0, C.jsxs)("details", {
          className: "manual-source",
          children: [
            (0, C.jsxs)("summary", {
              children: ["其他媒体资源", (0, C.jsx)("span", { children: Sl.length })],
            }),
            Sl.map((b) =>
              b.protocol === "HLS" && !b.downloadable
                ? T(b)
                : (0, C.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: "extra-media",
                      disabled: !b.downloadable,
                      "aria-pressed": l === b.url,
                      onClick: () => {
                        ((o.current = !0), y(b));
                      },
                      children: [b.format, " \xB7 ", b.name, b.downloadable ? "" : "（暂不支持）"],
                    },
                    b.url,
                  ),
            ),
          ],
        }),
    ],
  });
}
var A = Nt(Al(), 1),
  lh = [
    ["download", "link", "解析"],
    ["tasks", "download", "传输队列"],
    ["tools", "tools", "小工具"],
  ];
function Xy() {
  const update = globalThis.JiyingUpdates.useUpdates($);
  const ui=globalThis.JiyingWorkspace;
  const options=ui.useOptions($);
  const [historyFilter,setHistoryFilter]=$.useState("all"),[historyQuery,setHistoryQuery]=$.useState("");
  const [panText,setPanText]=$.useState("");
  const [engineText,setEngineText]=$.useState("");
  const [driveCounts,setDriveCounts]=$.useState(null);
  $.useEffect(()=>{
    const sync=(changes,area)=>{if(area==="session" && changes.driveCounts)setDriveCounts(changes.driveCounts.newValue);};
    chrome.storage.session.get("driveCounts").then(v=>setDriveCounts(v.driveCounts)).catch(()=>{});
    chrome.storage.onChanged.addListener(sync);
    return ()=>chrome.storage.onChanged.removeListener(sync);
  },[]);
  const batch = globalThis.JiyingBatch.useBatch($, pl);
  const batching = batch.rows.length > 0;
  const [range,setRange]=$.useState(null);
  const [filter,setFilter]=$.useState("all"), [query,setQuery]=$.useState("");
  const pane=$.useRef("download"), scroll=$.useRef({download:0,tasks:0,history:0,tools:0,pan:0,engine:0,settings:0});
  const toolAccess=$.useRef(null), componentFrom=$.useRef("tools");
  const [showUpdate,setShowUpdate]=$.useState(false);
  function openComponent(kind,text) {
    componentFrom.current=pane.current;
    if(kind==="pan")setPanText(text||"");
    else setEngineText(text||"");
    scroll.current[kind]=0;
    b(kind);
  }
  const [departing,setDeparting]=$.useState(null);
  const [dismiss,setDismiss]=$.useState(false);
  let t = (0, $.useRef)(!1),
    [l, e] = (0, $.useState)(vr(localStorage.getItem("jy-download-threads"))),
    [a, n] = (0, $.useState)("download"),
    [u, i] = (0, $.useState)("download"),
    [c, f] = (0, $.useState)([]),
    [s, v] = (0, $.useState)(!1),
    [g, r] = (0, $.useState)(""),
    [m, E] = (0, $.useState)(null),
    [S, M] = (0, $.useState)(null),
    [d, o] = (0, $.useState)(!1),
    [h, y] = (0, $.useState)(localStorage.getItem("jy-save-mode") === "ask"),
    [z, R] = (0, $.useState)(localStorage.getItem("theme") || "auto"),
    N = (0, $.useRef)(null),
    O = (0, $.useRef)(null),
    X = (0, $.useRef)(0),
    U = (0, $.useRef)(!1),
    ft = (0, $.useCallback)((_, Y = !1) => {setDismiss(false);E({message:_,danger:Y});}, []);
  const clipInfo=globalThis.JiyingClip.state(S,range);
  const [duplicate,setDuplicate]=$.useState(null);
  $.useEffect(()=>{setDuplicate(null);},[a,S?.url,S?.audioOnly,clipInfo.clip?.start,clipInfo.clip?.end,batching]);
  function Sl(_) {
    (y(_ === "ask"), localStorage.setItem("jy-save-mode", _));
  }
  async function T() {
    try {
      await chrome.tabs.create({ url: J1() });
    } catch (_) {
      ft(_.message, !0);
    }
  }
  let B = (0, $.useCallback)(async (_) => {
    if (U.current) return;
    U.current = !0;
    let Y = _?.quiet === !0;
    Y || v(!0);
    try {
      const files=["tasks","history"].includes(pane.current);
      const items=await pl("tasks",{files,refresh:!Y});
      if(!files && ["tasks","history"].includes(pane.current))f(await pl("tasks",{files:true}));
      else f(items);
      if(!Y)r("");
    } catch (gt) {
      r(gt.message);
    } finally {
      ((U.current = !1), Y || v(!1));
    }
  }, []);
  ((0, $.useEffect)(() => {
    let _ = () => {
        document.visibilityState === "visible" && B({ quiet: !0 });
      },
      Y = (fl, mn) => (
        mn?.id === chrome.runtime.id && fl?.target === "panel" && fl.action === "tasks-changed" && _(),
        !1
      );
    B();
    let gt = setInterval(_, 1500);
    return (
      chrome.runtime.onMessage.addListener(Y),
      document.addEventListener("visibilitychange", _),
      () => {
        (clearInterval(gt),
          chrome.runtime.onMessage.removeListener(Y),
          document.removeEventListener("visibilitychange", _));
      }
    );
  }, [B]),
    (0, $.useEffect)(() => {
      let _ = matchMedia("(prefers-color-scheme: dark)"),
        Y = () =>
          (document.documentElement.dataset.theme = z === "auto" ? (_.matches ? "dark" : "light") : z);
      return (
        Y(),
        localStorage.setItem("theme", z),
        _.addEventListener("change", Y),
        () => _.removeEventListener("change", Y)
      );
    }, [z]),
    (0, $.useEffect)(() => {
      if (!m) return;
      let remove;
      const timer=setTimeout(()=>{
        if(!globalThis.JiyingMotion.enabled()){E(null);return;}
        setDismiss(true);
        remove=setTimeout(()=>E(null),150);
      },4500);
      return ()=>{clearTimeout(timer);clearTimeout(remove);};
    }, [m]),
    (0, $.useLayoutEffect)(() => {
      pane.current=a;
      if(["tasks","history"].includes(a))B({quiet:true});
      const stage=N.current,request=X.current;
      const body=stage.querySelector('[data-view="'+a+'"] .single-panel-scroll');
      body.scrollTop=scroll.current[a]||0;
      const measure=()=>body.style.setProperty("--scrollbar-space",body.offsetWidth-body.clientWidth+"px");
      const observer=new ResizeObserver(measure);
      observer.observe(body);
      measure();
      globalThis.JiyingMotion.play(stage,O.current,()=>{
        if(X.current===request)setDeparting(null);
      });
      return ()=>observer.disconnect();
    }, [a]),
    (0, $.useEffect)(() => {
      let _ = () => (document.documentElement.dataset.input = "pointer"),
        Y = () => (document.documentElement.dataset.input = "keyboard");
      return (
        addEventListener("pointerdown", _),
        addEventListener("keydown", Y),
        () => {
          (removeEventListener("pointerdown", _), removeEventListener("keydown", Y));
        }
      );
    }, []));
  function b(next) {
    const prev=pane.current;
    if(prev===next)return;
    const stage=N.current;
    scroll.current[prev]=stage.querySelector('[data-view="'+prev+'"] .single-panel-scroll').scrollTop;
    if(next==="settings")scroll.current.settings=0;
    if(prev==="settings")setShowUpdate(false);
    X.current++;
    const plan=globalThis.JiyingMotion.capture(stage,next);
    O.current=plan;
    // 同帧提交导航高亮与页面，反向时可直接读取尚未结束的动画。
    (0,ah.flushSync)(()=>{
      setDeparting(plan?.leaving?.key||null);
      n(next);r("");
    });
  }
  function renderPage(key,children,footer=null) {
    const active=a===key;
    return (0,A.jsxs)("div",{
      className:"panel-page",
      "data-view":key,
      "data-active":active,
      "aria-hidden":!active,
      hidden:!active && departing!==key,
      children:[
        (0,A.jsx)("div",{className:"single-panel-scroll",children}),
        footer
      ]
    },key);
  }
  function showNewTasks(request) {
    // 解析或提交期间用户已离开时，保留当前页面，避免旧请求完成后把页面切走。
    if (request!==X.current || pane.current!=="download") return;
    setFilter("all");
    setQuery("");
    scroll.current.tasks=0;
    b("tasks");
  }
  async function V(allowDuplicateOf, all=false) {
    const request=X.current;
    if (batching) {
      if (!all && batch.readySelected.length === 0 && !batch.canSubmitCurrent) {
        const probed = await batch.probeSelected();
        if (probed?.summary) ft(probed.summary, !!probed.failed && !probed.ready);
        return;
      }
      const result = await batch.submit(h, l, {...options.value,all});
      if (result) {
        await B();
        ft(result.summary, !!result.failed);
        if (result.success && !result.failed && !result.stopped && !result.skipped) showNewTasks(request);
      }
      return;
    }
    if (!(t.current || !S || clipInfo.error)) {
      ((t.current = !0), o(!0), r(""));
      try {
        if (clipInfo.clip && !S.source) {
          const link=new URL(S.url);
          if (!["localhost","127.0.0.1","[::1]"].includes(link.hostname) &&
              !(await chrome.permissions.request({origins:[link.protocol+"//"+link.hostname+"/*"]})))
            throw Error("截取需要在浏览器内读取原视频，请允许访问该站点。");
        }
        const downloadOptions={saveAs:h,threads:l,clip:clipInfo.clip,allowDuplicateOf,folder:options.value.folder,audioRate:S.audioRate};
        const result=S.pair || S.source === "youtube" || S.requiresMux || S.hls
          ? await pl("sniff-download",{url:S.url,audioOnly:!!S.audioOnly,...downloadOptions})
          : await pl("download",{...S,title:S.name,captured:true,...downloadOptions});
        await B();
        if(result?.duplicate){
          if(result.duplicate.active){ft("相同任务已在传输队列中。");showNewTasks(request);}
          else if(request===X.current && pane.current==="download")
            setDuplicate({...result.duplicate,source:S.url,clip:JSON.stringify(clipInfo.clip),audio:!!S.audioOnly});
        }else showNewTasks(request);
      } catch (_) {
        r(_.message);
      } finally {
        ((t.current = !1), o(!1));
      }
    }
  }
  const section=a==="settings"?u:a;
  const base=["pan","engine"].includes(section)?componentFrom.current:section;
  const activeTab=base==="history"?"tasks":base;
  const backLabel="返回"+({tools:"小工具",tasks:"传输队列",history:"下载记录",download:"解析"}[componentFrom.current] || "解析");
  let st = (driveCounts?.active||0) + c.filter((_) => ["queued", "running", "downloading", "paused"].includes(_.status)).length;
  return (0, A.jsxs)("aside", {
    className: "single-panel actual-panel",
    "aria-label": "即影独立插件",
    children: [
      duplicate && a==="download" && duplicate.source===S?.url && duplicate.clip===JSON.stringify(clipInfo.clip) &&
        duplicate.audio===!!S?.audioOnly && (0,A.jsxs)(Z1,{
          title:"本机已有这个文件",onClose:()=>setDuplicate(null),
          actions:(0,A.jsxs)(A.Fragment,{children:[
            (0,A.jsx)(dn,{onClick:()=>{const id=duplicate.id;setDuplicate(null);V(id);},children:"仍要下载"}),
            (0,A.jsx)(dn,{className:"primary",onClick:async()=>{
              try{await pl("control",{id:duplicate.id,action:"show"});}
              catch(error){ft(error.message,true);}
              finally{setDuplicate(null);}
            },children:"显示文件"})
          ]}),
          children:[
            (0,A.jsx)("p",{className:"delete-task-title",children:duplicate.name||duplicate.title}),
            (0,A.jsx)("p",{children:[taskDate(duplicate.createdAt).day,taskDate(duplicate.createdAt).clock,"·",Ol(duplicate.bytes)].join(" ")}),
            (0,A.jsx)("p",{children:"再次下载会另存一份，保留原文件。"})
          ]
        }),
      (0, A.jsxs)("header", {
        className: "single-panel-header",
        children: [
          (0, A.jsx)(V1, { small: !0 }),
          (0, A.jsxs)("div", {
            children: [
              a !== "settings" && (0,A.jsx)(globalThis.JiyingUpdates.QuickUpdate, {
                React:$, update, active:st, details:()=>{i(a);setShowUpdate(true);b("settings");}
              }),
              (0, A.jsx)(sn, {
                icon: "settings",
                "data-update": update.state.badge || undefined,
                label: "打开设置",
                onClick: () => {
                  (a !== "settings" && i(a), b("settings"));
                },
              }),
            ],
          }),
        ],
      }),
      (0, A.jsxs)("nav", {
        className: "single-tabs",
        "aria-label": "插件导航",
        style: {
          "--tab-index": Math.max(
            0,
            lh.findIndex(([_]) => _ === activeTab),
          ),
        },
        children: [
          (0, A.jsx)("span", { className: "single-tab-indicator" }),
          lh.map(([_, Y, gt]) =>
            (0, A.jsxs)(
              "button",
              {
                className: activeTab === _ ? "selected" : "",
                "aria-current": activeTab === _ && a!=="settings" ? "page" : void 0,
                onClick: () => b(_),
                children: [
                  _==="tools" ? (0,A.jsx)(ui.Icon,{React:$,name:"tools",size:17}) : (0, A.jsx)(qt, { name: Y, size: 17 }),
                  gt,
                  _ === "tasks" && st > 0 && (0, A.jsx)("small", { children: st }),
                ],
              },
              _,
            ),
          ),
        ],
      }),
      (0,A.jsxs)("main",{className:"panel-stage","data-pane":a,ref:N,children:[
        renderPage("download",(0,A.jsxs)("div",{
          className:"parse-content",
          children:[
            (0, A.jsx)(pr, {
              batch, options, notify:ft, backgroundAll:()=>V(undefined,true),
              toolAccess,openPan:text=>openComponent("pan",text),
              audioOnly: !!S?.audioOnly,
              invalidate: () => {
                (M(null), setRange(null), r(""));
              },
              selectedUrl: S?.url,
              select: (_) => {
                if (_.audioOnly || _.directAudio) setRange(null);
                (M(_), r(""));
              },
            }),
            !batching && clipInfo.available && (0,A.jsx)(globalThis.JiyingClip.Editor,{
              React:$,info:clipInfo,range,change:setRange
            }),
            a==="download" && g && (0,A.jsx)("p",{className:"inline-error",role:"alert",children:g})
          ]
        }),(0, A.jsx)("footer", {
        className: "single-panel-footer " + ((!S && !batching) ? "quiet" : ""),
        children:
          (a==="download" || departing==="download")
            ? (0, A.jsxs)(A.Fragment, {
                children: [
                  (0, A.jsxs)("div", {
                    className: "selection-summary",
                    children: [
                      (0, A.jsx)("span", { children: S ? "已选资源 \xB7 " + S.format : "尚未选择视频" }),
                      (0, A.jsx)("strong", { children: S?.name || "解析视频后可选择画质" }),
                    ],
                  }),
                  (0, A.jsxs)("div", {
                    className: "location-setting",
                    children: [
                      (0, A.jsx)("label", { htmlFor: "save-location", children: "保存位置" }),
                      (0, A.jsxs)("select", {
                        id: "save-location",
                        "aria-label": "下载保存位置",
                        value: h ? "ask" : "default",
                        onChange: (_) => Sl(_.target.value),
                        children: [
                          (0, A.jsx)("option", { value: "default", children: "默认目录 / "+options.value.folder }),
                          (0, A.jsx)("option", { value: "ask", children: "每次选择文件夹\u2026" }),
                        ],
                      }),
                      (0, A.jsx)("button", {
                        type: "button",
                        "aria-label": "更改默认目录",
                        onClick: T,
                        children: "更改",
                      }),
                    ],
                  }),
                  (0, A.jsxs)(dn, {
                    className: "primary" + ((batching ? batch.busy : d) ? " is-loading" : ""),
                    icon: (batching ? batch.busy : d) ? "loader-2" : "download",
                    disabled: batching
                      ? batch.busy || (batch.selected.length === 0 && !batch.canSubmitCurrent)
                      : d || !S || !!clipInfo.error,
                    onClick: () => V(),
                    children: [
                      (0, A.jsx)("span", {
                        className: "save-label",
                        children: batching
                          ? batch.busy
                            ? (batch.mode === "probe" ? "正在解析…" : "正在提交…")
                            : batch.readySelected.length > 0
                              ? "开始下载（" + batch.readySelected.length + "）"
                              : batch.canSubmitCurrent
                                ? "下载当前视频"
                                : batch.selected.length > 0
                                  ? (batch.failedSelected.length === batch.selected.length
                                    ? "重试失败项（" + batch.failedSelected.length + "）"
                                    : "解析所选（" + batch.selected.length + "）")
                                  : "请选择视频"
                          : d
                            ? "正在提交\u2026"
                            : clipInfo.available && range ? "下载所选片段 MP4" : S?.audioOnly ? "下载原音轨 M4A" : S?.directAudio ? "下载 "+S.format+" 音频" : S?.pair || S?.source === "youtube" || S?.requiresMux
                              ? "下载 " + S.format.replace(/(\d)P/, "$1p") + " MP4"
                              : "下载文件",
                      }),
                      batching
                        ? !batch.busy && batch.totalSize && (0, A.jsx)("small", { className: "save-bytes", title: batch.totalSize, children: batch.totalSize })
                        : !range && (S?.size > 0 || S?.estimatedSize > 0) &&
                        (0, A.jsxs)("small", {
                          className: "save-bytes",
                          children: [S.size ? "" : "约 ", Ol(S.size || S.estimatedSize)],
                        }),
                    ],
                  }),
                ],
              })
            : (0, A.jsx)("p", { children: "即影 \xB7 视频下载" }),
      })),
        renderPage("tasks",(a==="tasks" || departing==="tasks") &&
            (0, A.jsx)(br, {
              driveCounts,viewDrive:()=>openComponent("pan"),goParse: () => b("download"),
              tasks: c,
              filter,setFilter,query,setQuery,browseHistory:()=>b("history"),
              loading: s,
              error: g,
              refresh: B,
              notify: ft,
            })
        ),
        renderPage("history",(a==="history" || departing==="history") && (0,A.jsx)(br,{
          driveCounts,viewDrive:()=>openComponent("pan"),goParse:()=>b("download"),tasks:c.filter(ui.terminal),filter:historyFilter,setFilter:setHistoryFilter,
          query:historyQuery,setQuery:setHistoryQuery,loading:s,error:g,refresh:B,notify:ft,history:true,browseHistory:()=>b("tasks")
        })),
        renderPage("tools",(a==="tools" || departing==="tools") && (0,A.jsx)(ui.Tools,{
          React:$,access:toolAccess,notify:ft,openComponent,submit:value=>{
            const parser=toolAccess.current;
            if(!parser || parser.busy){ft("请等当前解析结束再添加。",true);return false;}
            b("download");parser.submit(value);return true;
          }
        })),
        renderPage("engine",(a==="engine" || departing==="engine") && (0,A.jsx)(ui.Engine,{
          React:$,text:engineText,back:()=>b(componentFrom.current),backLabel,notify:ft,send:pl,preferredQuality:options.value.preferredQuality,
          showTasks:()=>{B();if(pane.current==="engine"){setFilter("all");setQuery("");scroll.current.tasks=0;b("tasks");}}
        })),
        renderPage("pan",(a==="pan" || departing==="pan") && (0,A.jsx)(ui.Drive,{
          React:$,text:panText,back:()=>b(componentFrom.current),backLabel,notify:ft,send:pl
        })),
        renderPage("settings",(a==="settings" || departing==="settings") &&
            (0, A.jsxs)("section", {
              children: [
                (0, A.jsx)("div", {
                  className: "single-view-heading",
                  children: (0, A.jsxs)("button", {
                    className: "single-back",
                    onClick: () => b(u),
                    children: [
                      (0, A.jsx)(qt, { name: "arrow-left", size: 17 }),
                      (0, A.jsx)("h2", { children: "设置" }),
                    ],
                  }),
                }),
                (0, A.jsxs)("div", {
                  className: "single-setting-section",
                  children: [
                    (0, A.jsx)("h3", { children: "外观" }),
                    (0, A.jsxs)("label", {
                      children: [
                        "主题",
                        (0, A.jsxs)("select", {
                          "aria-label": "主题",
                          value: z,
                          onChange: (_) => R(_.target.value),
                          children: [
                            (0, A.jsx)("option", { value: "auto", children: "跟随系统" }),
                            (0, A.jsx)("option", { value: "light", children: "浅色" }),
                            (0, A.jsx)("option", { value: "dark", children: "深色" }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                (0, A.jsxs)("div", {
                  className: "single-setting-section",
                  children: [
                    (0, A.jsx)("h3", { children: "保存位置" }),
                    (0, A.jsxs)("label", {
                      children: [
                        "保存方式",
                        (0, A.jsxs)("select", {
                          "aria-label": "默认保存方式",
                          value: h ? "ask" : "default",
                          onChange: (_) => Sl(_.target.value),
                          children: [
                            (0, A.jsx)("option", { value: "default", children: "默认下载目录 / "+options.value.folder }),
                            (0, A.jsx)("option", { value: "ask", children: "每次选择文件夹" }),
                          ],
                        }),
                      ],
                    }),
                    (0, A.jsxs)("div", {
                      className: "directory-actions",
                      children: [
                        (0, A.jsx)("span", { children: "浏览器默认目录" }),
                        (0, A.jsx)("button", { type: "button", onClick: T, children: "更改默认目录" }),
                      ],
                    }),
                  ],
                }),
                (0, A.jsxs)("div", {
                  className: "single-setting-section",
                  children: [
                    (0, A.jsx)("h3", { children: "下载" }),
                    (0, A.jsxs)("label", {
                      children: [
                        "下载连接数",
                        (0, A.jsxs)("select", {
                          "aria-label": "下载连接数",
                          value: l,
                          onChange: (_) => {
                            let Y = vr(_.target.value);
                            (e(Y), localStorage.setItem("jy-download-threads", String(Y)));
                          },
                          children: [
                            (0, A.jsx)("option", { value: "8", children: "自动提速 · 最多 8 路" }),
                            (0, A.jsx)("option", { value: "4", children: "最多 4 路" }),
                            (0, A.jsx)("option", { value: "2", children: "最多 2 路" }),
                            (0, A.jsx)("option", { value: "1", children: "单连接" }),
                          ],
                        }),
                      ],
                    }),
                    (0, A.jsx)("p", { children: "按文件大小和来源能力自动分配连接。遇到限流会退让，不支持分片时使用单连接。" }),
                  ],
                }),
                (0, A.jsxs)("div", {
                  className: "single-setting-section",
                  children: [
                    (0, A.jsx)("h3", { children: "视频画质" }),
                    (0,A.jsxs)("label",{children:["默认画质",(0,A.jsx)("select",{"aria-label":"单条默认画质",
                      value:options.value.preferredQuality,onChange:event=>options.change({preferredQuality:Number(event.target.value)}),
                      children:[0,4320,2160,1440,1080,720,480].map(n=>(0,A.jsx)("option",{value:n,children:n?"优先 "+n+"p":"最高可用画质"},n))})]}),
                    (0, A.jsx)("p", {
                      children: "自动匹配可用档位，批量选片可单独设置。完整下载保留原编码，截取时在本地重新编码。",
                    }),
                  ],
                }),
                (0,A.jsx)(ui.Options,{React:$,options,notify:ft}),
                (0, A.jsx)(globalThis.JiyingUpdates.Section, { React: $, update, active: st, show:showUpdate, setShow:setShowUpdate }),
              ],
            })
        ),
      ]}),
      m &&
        (0, A.jsxs)("div", {
          className: "single-notice " + (m.danger ? "danger-text" : ""),
          "data-dismiss":dismiss||undefined,
          role: "status",
          children: [
            (0, A.jsx)(qt, { name: m.danger ? "alert-circle" : "circle-check", size: 16 }),
            m.message,
          ],
        }),
    ],
  });
}
(0,eh.createRoot)(document.getElementById("root")).render((0,A.jsx)(Xy,{}));})();
/*! Bundled license information:

react/cjs/react.production.js:
  (**
   * @license React
   * react.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

scheduler/cjs/scheduler.production.js:
  (**
   * @license React
   * scheduler.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom.production.js:
  (**
   * @license React
   * react-dom.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-client.production.js:
  (**
   * @license React
   * react-dom-client.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react-jsx-runtime.production.js:
  (**
   * @license React
   * react-jsx-runtime.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
