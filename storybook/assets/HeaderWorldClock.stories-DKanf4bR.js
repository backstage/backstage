import{j as t}from"./iframe-BtvOo3VJ.js";import{HeaderWorldClock as m}from"./HeaderWorldClock-CcIXjz0M.js";import{w as l}from"./appWrappers-CflYi_dm.js";import{H as a}from"./Header-DpRXJlMt.js";import"./preload-helper-PPVm8Dsz.js";import"./HeaderLabel-DvjOHZk7.js";import"./Grid-bbspS7Yu.js";import"./Link-DuzQegch.js";import"./index-BxIQf1PS.js";import"./lodash-D86qO5CC.js";import"./useApp-BlgU15Pb.js";import"./index-CRhF2GZ1.js";import"./useAnalytics-CweZcKfC.js";import"./makeStyles-DjdqxF1h.js";import"./WebStorage-DvF1ziog.js";import"./useAsync-DsG1JTfH.js";import"./useMountedState-CuBZjg5F.js";import"./componentData-BJyiWzGY.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtVtmIpa.js";import"./useIsomorphicLayoutEffect-DBeyQSI7.js";import"./openLink-B4sF6Lbl.js";import"./BUIProvider-B_7dgsEJ.js";import"./Helmet-BTt3QmaE.js";import"./Box-BjWU-mET.js";import"./styled-Bb6o9QIt.js";import"./Breadcrumbs-Mztl_2IG.js";import"./index-B9sM2jn7.js";import"./Popover-CAPgTHTq.js";import"./Modal-BivuGSOy.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-opGQlGr5.js";import"./List-BKaInF8G.js";import"./ListContext-yu5jyXor.js";import"./ListItem-DJzclcwB.js";import"./Page-OulylTjc.js";import"./useMediaQuery-Bw05xPZE.js";import"./Tooltip-D2hUu2Gk.js";import"./Popper-eLV5cbxG.js";const M={title:"Plugins/Home/Components/HeaderWorldClock",decorators:[o=>l(t.jsx(o,{}))],tags:["!manifest"]},e=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!0};return t.jsx(a,{title:"Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})},r=()=>{const o=[{label:"NYC",timeZone:"America/New_York"},{label:"UTC",timeZone:"UTC"},{label:"STO",timeZone:"Europe/Stockholm"},{label:"TYO",timeZone:"Asia/Tokyo"}],i={hour:"2-digit",minute:"2-digit",hour12:!1};return t.jsx(a,{title:"24hr Header World Clock",pageTitleOverride:"Home",children:t.jsx(m,{clockConfigs:o,customTimeFormat:i})})};e.__docgenInfo={description:"",methods:[],displayName:"Default"};r.__docgenInfo={description:"",methods:[],displayName:"TwentyFourHourClocks"};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`() => {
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
