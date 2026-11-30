import{j as t}from"./iframe-DEE2ntX9.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-BClUZ7Td.js";import{w as l}from"./appWrappers-D0r_z6Mo.js";import{H as a}from"./Header-B7L1WRpZ.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-BMIUMqBp.js";import"./Grid-DzYeqkKw.js";import"./Link-DZoXW6bk.js";import"./index-DgUwyWk_.js";import"./lodash-D-NQFeE8.js";import"./useApp-DgTx3qTy.js";import"./index-BR6knnln.js";import"./useAnalytics-DG-d0FU2.js";import"./makeStyles-CdyX-W-o.js";import"./WebStorage-COWafxLN.js";import"./useAsync-BR86jiHV.js";import"./useMountedState-DvW0VLFc.js";import"./componentData-DoGdBIf0.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-B-759oDQ.js";import"./useIsomorphicLayoutEffect-LmQHX0Mi.js";import"./BUIProvider-DFVCXCrR.js";import"./Helmet-CORE7oEW.js";import"./Box-oy3uXA8J.js";import"./styled-DxyUEIWH.js";import"./Breadcrumbs-Bm6gixZg.js";import"./index-B9sM2jn7.js";import"./Popover-_9MvPKdi.js";import"./Modal-DWranzwx.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-C1AFBNhy.js";import"./List-BAO2IlFS.js";import"./ListContext-ppFDCuFR.js";import"./ListItem-Bkq2ewJL.js";import"./Page-CIv7BQnT.js";import"./useMediaQuery-BLRxn2vY.js";import"./Tooltip-CehoHMw5.js";import"./Popper-CZ94aBsx.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
