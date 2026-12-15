import{j as t}from"./iframe-BZBObgiA.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BAtF0B-g.js";import{w as l}from"./appWrappers-CqQ_uH0V.js";import{H as a}from"./Header-gGQ5kcvX.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-D9acMsS1.js";import"./Grid-CftrESZV.js";import"./Link-9C0ZPH1r.js";import"./index-CNrH1smk.js";import"./lodash-Kht4WEvb.js";import"./useApp-CsgSpmto.js";import"./index-BogpzMTj.js";import"./useAnalytics-Be6Ju6f6.js";import"./makeStyles-drSQGLLH.js";import"./WebStorage-C6F3i_h-.js";import"./useAsync-kh8ek1AN.js";import"./useMountedState-BA5AyW1E.js";import"./componentData-D9n_98Zz.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Zc-JOBVC.js";import"./useIsomorphicLayoutEffect-Bb7-gueE.js";import"./BUIProvider-Ckpp5aJj.js";import"./Helmet-BkLMjzJZ.js";import"./Box-CmmHBkSw.js";import"./styled-TyPmbUnR.js";import"./Breadcrumbs-CqwFctf6.js";import"./index-B9sM2jn7.js";import"./Popover-Bm4FzLdZ.js";import"./Modal-BFBGpRP4.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-9qItfgFK.js";import"./List-bIT8nTf-.js";import"./ListContext-Dz8cW78l.js";import"./ListItem-90uLtDEQ.js";import"./Page-DDcq1U6A.js";import"./useMediaQuery-Dh1b4iuf.js";import"./Tooltip-52RdRNFh.js";import"./Popper-tCOLNO7M.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
