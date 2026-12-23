import{j as e}from"./iframe-Czp0IO4u.js";import{H as o}from"./Header-BZ2Mn7jx.js";import{P as p}from"./Page-By7JCjbb.js";import{H as r}from"./HeaderLabel-BlknMVBf.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-iIv6dmC-.js";import"./Box-CNFftkIK.js";import"./styled-DvpQmEJf.js";import"./Grid-Bnrb_rn-.js";import"./makeStyles-j7OK5hhA.js";import"./Breadcrumbs-Cks-h8Pm.js";import"./index-B9sM2jn7.js";import"./Popover-v2VfvxqE.js";import"./Modal-CEFlmgsj.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-B6OxfFsW.js";import"./List-CfYa4neU.js";import"./ListContext-BDGk_PGl.js";import"./ListItem-CnJplLoU.js";import"./Link-C6jV1BTy.js";import"./index-D7odr354.js";import"./lodash-BIiJb8PW.js";import"./useApp-CADgf7Cd.js";import"./index-7g8LZ60G.js";import"./useAnalytics-DCH-TnqQ.js";import"./Page-Bhl_ScuP.js";import"./useMediaQuery-Bt_oFpxm.js";import"./Tooltip-e3FkLGjw.js";import"./Popper-3knIXjsu.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
