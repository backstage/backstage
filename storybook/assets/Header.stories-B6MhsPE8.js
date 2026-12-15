import{j as e}from"./iframe-lfC7jl7C.js";import{H as o}from"./Header-C29NDExO.js";import{P as p}from"./Page-f65HV_xF.js";import{H as r}from"./HeaderLabel-D1nnm00k.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-CZ1_dqcu.js";import"./Box-CwMru1Pq.js";import"./styled-aB_792MA.js";import"./Grid-Cm1tal2q.js";import"./makeStyles-Bgh-0x3-.js";import"./Breadcrumbs-CcFn0ej6.js";import"./index-B9sM2jn7.js";import"./Popover-DeReR3C0.js";import"./Modal-DpJLosgn.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-DXZ4IKOs.js";import"./List-C8UpW5u0.js";import"./ListContext-B9QR-Z3k.js";import"./ListItem-1cBYsync.js";import"./Link-CqKVhv17.js";import"./index-PunHDeM8.js";import"./lodash-DqeHHF7v.js";import"./useApp-VuBtZjyr.js";import"./index-DlmPeFV2.js";import"./useAnalytics-DZbBlTdd.js";import"./Page-CgQZ9Rdv.js";import"./useMediaQuery-D2s6nqaZ.js";import"./Tooltip-BLkcWKEc.js";import"./Popper-CIPcxMuE.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
