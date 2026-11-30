import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DEE2ntX9.js";import{T as y}from"./TestRouter-D54bd0QY.js";import{P as l}from"./PluginHeader-CP6v463h.js";import{C as p}from"./Container-BwJqWHIV.js";import{T as t}from"./Text-EEVoNUix.js";import{B as j}from"./BUIProvider-DFVCXCrR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BR6knnln.js";import"./index-LfhxIpwK.js";import"./utils-B1B27vMU.js";import"./useObjectRef-DuWtVpWa.js";import"./useCollection-BwZ5_x_m.js";import"./useFocusRing-nhQpDwi9.js";import"./Hidden-B-8ILQrm.js";import"./keyboard-DmcBtrHf.js";import"./getMetaValue-DAjHZOEB.js";import"./FocusScope-DOkYJEDg.js";import"./useEvent-BHozn2gW.js";import"./I18nProvider-i9_XOPpi.js";import"./usePress-C0d3RHq4.js";import"./textSelection-PLqaCGUS.js";import"./useControlledState--PPa3adX.js";import"./Link-DDJf-9Hd.js";import"./useLink-Bfr6c3XK.js";import"./useHover-BKxoqtDF.js";import"./useLocalizedStringFormatter-BNnOGBsH.js";import"./Button-1-ZPT8s_.js";import"./Label-BKfkKIGK.js";import"./useLabel-bP1Bvbai.js";import"./useLabels-DSIwTtOS.js";import"./number-k-X4nBqu.js";import"./useButton-Bt-6yObf.js";import"./Menu-CHwA4HCG.js";import"./Autocomplete-CDXZFB2e.js";import"./useLoadMoreSentinel-CUjFojVw.js";import"./Input-CaPuF-Ig.js";import"./ListBox-COMPR0MC.js";import"./SelectionIndicator-BzzC_sim.js";import"./Text-1D7x-RoI.js";import"./useListState-D6mdTJ4O.js";import"./Dialog-6ACZLHjg.js";import"./Heading-C6fs-WHj.js";import"./useOverlayTriggerState-CNh_40gw.js";import"./VisuallyHidden-CVpKRT_Y.js";import"./animation-BDfcdPPX.js";import"./SearchField-pl4bR45z.js";import"./FieldError-DPPDBguU.js";import"./Form-BYMvuxY7.js";import"./useFormValidation-D8gN3-JM.js";import"./useTextField-CCXi07HR.js";import"./useField-C8P-fTjo.js";import"./useFormReset-Ccaa2yR_.js";import"./Virtualizer-B8iGdi9S.js";import"./useFilter-DpU-8xCy.js";import"./getNodeText-zJc5VQKJ.js";import"./BUIRoutingProvider-BKR7eviO.js";import"./Link-BaXAC_qL.js";import"./Tooltip-aamtZTMx.js";import"./useTooltipTriggerState-DmhS9Kww.js";import"./VisuallyHidden-DJFsY7hz.js";import"./Tabs-bwar_iKE.js";import"./useHasTabbableChild-8Jjh3APl.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
