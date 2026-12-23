import{j as e}from"./iframe-qNBXTBGT.js";import{H as o}from"./Header-Cni6Y7N7.js";import{P as p}from"./Page-C-NChZ4y.js";import{H as r}from"./HeaderLabel-CZCRJT4q.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-DAij-gJS.js";import"./Box-e0KGXT90.js";import"./styled-DmSSXiWO.js";import"./Grid-DHMpcnI4.js";import"./makeStyles-NDekU5L0.js";import"./Breadcrumbs-ChZTYiH_.js";import"./index-B9sM2jn7.js";import"./Popover-CgRx2uJK.js";import"./Modal-CUCkmd34.js";import"./classCallCheck-CJbo0-Fb.js";import"./Portal-CIl5tRzv.js";import"./List-Bw4DSo0K.js";import"./ListContext-Dhvog3c0.js";import"./ListItem-DTw9nVOc.js";import"./Link-BoSrEe9u.js";import"./index-BONsOiSi.js";import"./lodash-DzIz3-I-.js";import"./useApp-D6u3vTj7.js";import"./index-C7xKpQf5.js";import"./useAnalytics-CxdnFujr.js";import"./Page-BBWVNENZ.js";import"./useMediaQuery-C5hHJKwf.js";import"./Tooltip-BByz_9P9.js";import"./Popper-D0-El8c9.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
