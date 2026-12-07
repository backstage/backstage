import{j as e}from"./iframe-Dp8v_Dt_.js";import{H as o}from"./Header-CfchTS9y.js";import{P as p}from"./Page-Br1JdQbE.js";import{H as r}from"./HeaderLabel-e0EUX7DU.js";import"./preload-helper-PPVm8Dsz.js";import"./Helmet-D3YbK3F8.js";import"./Box-BZ4lie7I.js";import"./styled-BwLwkkbm.js";import"./Grid-CAjlLqvr.js";import"./makeStyles-CXuZlD6m.js";import"./Breadcrumbs-CB5epDwQ.js";import"./index-B9sM2jn7.js";import"./Popover-D4mf7e5w.js";import"./Modal-CarA9G94.js";import"./classCallCheck-MFKM5G8b.js";import"./Portal-CzzNAfhq.js";import"./List-CGsnBXVO.js";import"./ListContext-CmrBQSJq.js";import"./ListItem-D4Ct_-TD.js";import"./Link-bQWgthyj.js";import"./index-Dn4ovwjN.js";import"./lodash-DIFgYVFN.js";import"./useApp-DQPGeL76.js";import"./index-DAgBdbrS.js";import"./useAnalytics-BjCEFBxc.js";import"./Page-BtpTbMDS.js";import"./useMediaQuery-0au5Ckbs.js";import"./Tooltip-B4m1yNLD.js";import"./Popper-BioBesYl.js";const k={title:"Layout/Header",component:o,argTypes:{type:{options:["home","tool","service","website","library","app","apis","documentation","other"],control:{type:"select"}}},tags:["!manifest"]},a=e.jsxs(e.Fragment,{children:[e.jsx(r,{label:"Owner",value:"players"}),e.jsx(r,{label:"Lifecycle",value:"Production"}),e.jsx(r,{label:"Tier",value:"Level 1"})]}),t=i=>{const{type:s}=i;return e.jsx(p,{themeId:s,children:e.jsx(o,{...i,children:a})})};t.args={type:"home",title:"This is a title",subtitle:"This is a subtitle"};t.__docgenInfo={description:"",methods:[],displayName:"Default",props:{type:{required:!0,tsType:{name:"string"},description:""},title:{required:!0,tsType:{name:"string"},description:""},subtitle:{required:!0,tsType:{name:"string"},description:""}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`(args: {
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
