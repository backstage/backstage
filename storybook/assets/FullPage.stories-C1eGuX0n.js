import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CD2zXzcs.js";import{T as y}from"./TestRouter-BLLec5EG.js";import{P as l}from"./PluginHeader-DeCZbGOf.js";import{C as p}from"./Container-BjhTilsF.js";import{T as t}from"./Text-CeKrLRnF.js";import{B as j}from"./BUIProvider-BNGSG2qf.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Beao2-J4.js";import"./index-BspdXi3g.js";import"./utils-Cj-oO68f.js";import"./useObjectRef-DJRh9JGT.js";import"./useCollection-O4KBuHYd.js";import"./CollectionBuilder-Cyq6pSSF.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./Hidden-CrgFtWjX.js";import"./keyboard-CSdOPl3x.js";import"./getMetaValue-mx_gdn-H.js";import"./FocusScope-BZkpYYEI.js";import"./useEvent-D-5YRUsj.js";import"./useFocusRing-W3-tBIz4.js";import"./I18nProvider-C7ftY33w.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./useControlledState-CRXFSynv.js";import"./Link-BzpJhRor.js";import"./useLink-BvHtmNpA.js";import"./useHover-B3zKue9k.js";import"./useLocalizedStringFormatter-DJWG3Vhf.js";import"./Button-BB9k1ggQ.js";import"./Label-ChYh3kUK.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./number-D1CSN5V1.js";import"./useButton-DKhLijhh.js";import"./Menu-BqwFTt7-.js";import"./Autocomplete-Yp-3bB0I.js";import"./useLoadMoreSentinel-D4DGkhAC.js";import"./Input-DvwOjczd.js";import"./ListBox-DaFlhM3r.js";import"./SelectionIndicator-Cudpc3Yz.js";import"./Separator-DOjR7akC.js";import"./Text-BRGDf89B.js";import"./useListState-BXa6KAvL.js";import"./Dialog-B6T02D1_.js";import"./Heading-CRGjiz_z.js";import"./useOverlayTriggerState-2Em1B9I2.js";import"./VisuallyHidden-vJlZYNUz.js";import"./animation-BsP_TlyG.js";import"./SearchField-Cnc5PPMl.js";import"./FieldError-DZpOcghp.js";import"./Form-B7GEKlDv.js";import"./useFormValidation-UnarOL8N.js";import"./useTextField-DKtq2jTo.js";import"./useField-CoyaFY-a.js";import"./useFormReset-CmlNva1e.js";import"./Virtualizer-QNckG1s4.js";import"./useFilter--tFf9cou.js";import"./getNodeText-UpI46fZS.js";import"./BUIRoutingProvider-BKV06I-g.js";import"./Link-DKyjRkiD.js";import"./Tooltip-D2LorJG_.js";import"./useTooltipTriggerState-CaheGJEl.js";import"./VisuallyHidden-DQGfJsSB.js";import"./Tabs-II6oksiL.js";import"./useHasTabbableChild-ATXnCLiV.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
