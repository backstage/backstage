import{j as t}from"./iframe-BQijJ9-k.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-Bh1oX2ms.js";import{w as l}from"./appWrappers-D9W6TI_H.js";import{H as a}from"./Header-Cro3n6m2.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-M2oUaiLH.js";import"./Grid-BOljSSdQ.js";import"./Link-Dik6rLBh.js";import"./index-CvFFMRh9.js";import"./lodash-Df_iZ0BT.js";import"./useApp-gBt0nKQY.js";import"./index-DC4ICdv5.js";import"./useAnalytics-Cr5q_2hM.js";import"./makeStyles-DgpXs66I.js";import"./WebStorage-CO72Nfbi.js";import"./useAsync-CoYJRoLP.js";import"./useMountedState-C9b_TujA.js";import"./componentData-DFsiES8I.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-B5nXfVzw.js";import"./useIsomorphicLayoutEffect-Dogvx9ds.js";import"./openLink-DedvWc5P.js";import"./BUIProvider-BDKuD02b.js";import"./Helmet-rlf1gaTA.js";import"./Box-Dh2v2kXe.js";import"./styled-C7J0UE1m.js";import"./Breadcrumbs-DxfIYP46.js";import"./index-B9sM2jn7.js";import"./Popover-BYQ_rynL.js";import"./Modal-DQVCQI4-.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CpDrdfMZ.js";import"./List-5KRpfBsF.js";import"./ListContext-ClDIjyPj.js";import"./ListItem-BdpzqnY0.js";import"./Page-1Ub-QwkZ.js";import"./useMediaQuery-CGsFlmWa.js";import"./Tooltip-JbSJvb_U.js";import"./Popper-CGinMiVL.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
