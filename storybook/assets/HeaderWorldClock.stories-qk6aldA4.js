import{j as t}from"./iframe-CRjrwID-.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BRvp6tZP.js";import{w as l}from"./appWrappers-DySnSRnW.js";import{H as a}from"./Header-RzfXMk0J.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DfNy1O6T.js";import"./Grid-Dmk3TjEu.js";import"./Link-CBfEz2I7.js";import"./index-Ddt8zIMq.js";import"./lodash-CvF2oDok.js";import"./useApp-ChqQsVVK.js";import"./index-C34_sPrG.js";import"./useAnalytics-BwG52NMh.js";import"./makeStyles-BFJc3IGj.js";import"./WebStorage-CsZGkLwP.js";import"./useAsync-DkmWHLEt.js";import"./useMountedState-pbVqDaLp.js";import"./componentData-DZVqOMOc.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-D9WUwA7t.js";import"./useIsomorphicLayoutEffect-CLTpaMP_.js";import"./openLink-C3dJP0L_.js";import"./BUIProvider-GKGmxR_w.js";import"./Helmet-B3TJXGT0.js";import"./Box-9Fv7TauT.js";import"./styled-DvfUB9w5.js";import"./Breadcrumbs-Up4O9ntr.js";import"./index-B9sM2jn7.js";import"./Popover-CTjBJDxw.js";import"./Modal-BpxxqVzz.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-B66D2ry6.js";import"./List-CCGJPhUc.js";import"./ListContext-BgW5enBU.js";import"./ListItem-B7Ne2lEC.js";import"./Page-BZUY0Fx-.js";import"./useMediaQuery-BWlo8G1p.js";import"./Tooltip-CsNO3q7s.js";import"./Popper-DapqY02C.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  };
  return <Header title="Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`() => {
  const clockConfigs: ClockConfig[] = [{
    label: 'NYC',
    timeZone: 'America/New_York'
  }, {
    label: 'UTC',
    timeZone: 'UTC'
  }, {
    label: 'STO',
    timeZone: 'Europe/Stockholm'
  }, {
    label: 'TYO',
    timeZone: 'Asia/Tokyo'
  }];
  const timeFormat: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  };
  return <Header title="24hr Header World Clock" pageTitleOverride="Home">
      <HeaderWorldClock clockConfigs={clockConfigs} customTimeFormat={timeFormat} />
    </Header>;
}`,...r.parameters?.docs?.source}}};const Q=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,Q as __namedExportsOrder,M as default};
