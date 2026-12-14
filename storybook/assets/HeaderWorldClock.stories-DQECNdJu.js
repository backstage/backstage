import{j as t}from"./iframe-D67aw3Li.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BmyaWpc2.js";import{w as l}from"./appWrappers-BIY4W_s-.js";import{H as a}from"./Header-CljTGDsr.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-CaJkgmdh.js";import"./Grid-hHCin1Bi.js";import"./Link-CPadkgF-.js";import"./index-Beq-tiRf.js";import"./lodash-BvWCsFeg.js";import"./useApp-2ogZLnun.js";import"./index-BtXVHX1Z.js";import"./useAnalytics-vSj24vIb.js";import"./makeStyles-D2lcYxEk.js";import"./WebStorage-D0bYjfNY.js";import"./useAsync-TJfTvce9.js";import"./useMountedState-Cuu9MA2f.js";import"./componentData-Beb8meu5.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BPc84k1b.js";import"./useIsomorphicLayoutEffect-CAgXwFmj.js";import"./BUIProvider-B-mcGw7P.js";import"./Helmet-DpTEN2z6.js";import"./Box-Dfcnqe3A.js";import"./styled-DMQ-XtRI.js";import"./Breadcrumbs-bPgiyV6F.js";import"./index-B9sM2jn7.js";import"./Popover-DktkEsRt.js";import"./Modal-CqM-qHhu.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CAKjIL78.js";import"./List-B5D3lpjQ.js";import"./ListContext-DPKYQhNC.js";import"./ListItem-DF9MjJ6l.js";import"./Page-BUb04OzE.js";import"./useMediaQuery-DoBExRZq.js";import"./Tooltip-BDBlJ7Zu.js";import"./Popper-BHbjOULo.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
}`,...r.parameters?.docs?.source}}};const M=["Default","TwentyFourHourClocks"];export{e as Default,r as TwentyFourHourClocks,M as __namedExportsOrder,L as default};
