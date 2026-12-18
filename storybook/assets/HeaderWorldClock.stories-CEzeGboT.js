import{j as t}from"./iframe-CpWFrTv6.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Df3OV7tb.js";import{w as l}from"./appWrappers-DraHfE38.js";import{H as a}from"./Header-BiHRBM3F.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-ByRQ_mqK.js";import"./Grid-DhlLsH_3.js";import"./Link-DyMed6wB.js";import"./index-DNwdOTNG.js";import"./lodash-dCeCRnk5.js";import"./useApp-Y5vqdHcZ.js";import"./index-D7Tj90YG.js";import"./useAnalytics-DNFcRVyM.js";import"./makeStyles-CCPj-u6P.js";import"./WebStorage-DeMqnmX6.js";import"./useAsync-C2SvNIhW.js";import"./useMountedState-Ba0ZEmvz.js";import"./componentData-DdZ09z9j.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-oJGJYXWl.js";import"./useIsomorphicLayoutEffect-BqJuEw3W.js";import"./openLink-CRSUmF9H.js";import"./BUIProvider-B0bo4_7X.js";import"./Helmet-Bqzk3dta.js";import"./Box-CnyjrPsv.js";import"./styled-Bx-xf_P6.js";import"./Breadcrumbs-ciFVd-Wm.js";import"./index-B9sM2jn7.js";import"./Popover-CiEmr-W3.js";import"./Modal-BgZwdqYa.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-BRtVF6wN.js";import"./List-bF5gwweP.js";import"./ListContext-Cb6NnFp9.js";import"./ListItem-tUNMvU-N.js";import"./Page-Cxc8wSvx.js";import"./useMediaQuery-035DxzP3.js";import"./Tooltip-h_Nu5TpF.js";import"./Popper-D3muOjJ_.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
