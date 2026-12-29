import{j as e}from"./iframe-DTXOtOZy.js";import{H as o}from"./Header-DJg_4Qvo.js";import{P as p}from"./Page-CPlBQnu0.js";import{H as r}from"./HeaderLabel-DzS0FPnj.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-DDiVnshE.js";import"./Box-DanvFdsO.js";import"./styled-DdbttJ-v.js";import"./Grid-DbFu5UFc.js";import"./makeStyles-DppgwICK.js";import"./Breadcrumbs-CREflKA0.js";import"./index-B9sM2jn7.js";import"./Popover-BpTv8o3r.js";import"./Modal-wmlAg_tO.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-QMwL3Gs8.js";import"./List-B0yuvf42.js";import"./ListContext-DCt4BUUz.js";import"./ListItem-DomS8I0E.js";import"./Link-Dste1sG0.js";import"./index-DUi14rSv.js";import"./lodash-BeHbDZ77.js";import"./useApp-8AqWzNfy.js";import"./index-jYZ2XcOv.js";import"./useAnalytics-Dlg4zNIP.js";import"./Page-VQ5JJwcL.js";import"./useMediaQuery-DWGEtYGa.js";import"./Tooltip-DdP-m5P4.js";import"./Popper-6knIaRYh.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
  type: string;
  title: string;
  subtitle: string;
}) => {
  const {
    type
  } = args;
  return <Page themeId={type}>
      <Header {...args}>{labels}</Header>
    </Page>;
}`,...t.parameters?.docs?.source}}};const z=["Default"];export{t as Default,z as __namedExportsOrder,k as default};
