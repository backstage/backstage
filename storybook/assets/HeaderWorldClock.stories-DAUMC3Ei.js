import{j as t}from"./iframe-C4SoTSOG.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CvLvXlJc.js";import{w as l}from"./appWrappers-CHvvTTcw.js";import{H as a}from"./Header-aJaRv77p.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DvnUczfr.js";import"./Grid-DagZbiyR.js";import"./Link-NdHrk9Tw.js";import"./index-pZ7yfnhk.js";import"./lodash-TIqHiRPn.js";import"./useApp-CQC1Ahil.js";import"./index-DJHllSuw.js";import"./useAnalytics-BcGzQ_oV.js";import"./makeStyles-C5YmILod.js";import"./WebStorage-B_w61uH8.js";import"./useAsync-OJSNEHE3.js";import"./useMountedState-DVHst2iu.js";import"./componentData-Cge-8to_.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BT9EATiq.js";import"./useIsomorphicLayoutEffect-CGMNIzEx.js";import"./BUIProvider-aqW_oSCz.js";import"./Helmet-AzQFfPTV.js";import"./Box-4_FKlsTX.js";import"./styled-BZoj_5jb.js";import"./Breadcrumbs-DaMAvBT2.js";import"./index-B9sM2jn7.js";import"./Popover-DWjbigUe.js";import"./Modal-JCwbnsRW.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DdLSqdYJ.js";import"./List-BjfExLWR.js";import"./ListContext-KvsVxSIx.js";import"./ListItem-B0k8OQ6l.js";import"./Page-hK2613Nr.js";import"./useMediaQuery-epJA3WIB.js";import"./Tooltip-Br2YAlL6.js";import"./Popper-S7rAtv5N.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
