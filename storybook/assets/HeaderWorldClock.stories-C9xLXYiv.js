import{j as t}from"./iframe-DIzYURGG.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CwrlQD18.js";import{w as l}from"./appWrappers-BV8U_joI.js";import{H as a}from"./Header-CTSfQlcc.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-qDjbaWT3.js";import"./Grid-BwVJYRoQ.js";import"./Link-DqXWClhA.js";import"./index-SHrBS6G2.js";import"./lodash-CT00A4ZK.js";import"./useApp-RRidHd7x.js";import"./index-CZvxqxY-.js";import"./useAnalytics-RU_0cBLZ.js";import"./makeStyles-BiGiiSgg.js";import"./WebStorage-DdQ28wJS.js";import"./useAsync-BRiXsCBE.js";import"./useMountedState-dwi_6SIA.js";import"./componentData-CCxdLwvC.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Cn3TnrVz.js";import"./useIsomorphicLayoutEffect-DEpgEiiN.js";import"./BUIProvider-bcdAyDkx.js";import"./Helmet-YLFn8OeO.js";import"./Box-Dd3D3vOV.js";import"./styled-0Z99DvJM.js";import"./Breadcrumbs-u-JtfkIu.js";import"./index-B9sM2jn7.js";import"./Popover-CTMzwDEK.js";import"./Modal-6qnLBN41.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CtYWfh-j.js";import"./List-Ch2re-IP.js";import"./ListContext-DYqVr-31.js";import"./ListItem-5lStQ7xs.js";import"./Page-DmaptBkD.js";import"./useMediaQuery-BjLxiPfa.js";import"./Tooltip-clLeeIkI.js";import"./Popper-CzPXwbal.js";const L={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
